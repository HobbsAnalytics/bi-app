from .models import TableMeta, ValidatedStarSchema


SAMPLE_METRIC_VIEW_YAML = """version: 1.1

source: hobbs.default.lineitem

joins:
  - name: orders
    source: hobbs.default.orders
    "on": source.l_orderkey = orders.o_orderkey
    joins:
      - name: customer
        source: hobbs.default.customer
        "on": o_custkey = customer.c_custkey
        joins:
          - name: customer_nation
            source: hobbs.default.nation
            "on": c_nationkey = customer_nation.n_nationkey
  - name: supplier
    source: hobbs.default.supplier
    "on": source.l_suppkey = supplier.s_suppkey
  - name: part
    source: hobbs.default.part
    "on": source.l_partkey = part.p_partkey

dimensions:
  - name: ship_date
    expr: l_shipdate
    comment: "The date when the line item was shipped"
    display_name: Ship Date
    format:
      type: date
      date_format: year_month_day
      leading_zeros: true
    synonyms:
      - shipment date
  - name: order_date
    expr: orders.o_orderdate
    comment: "The date on which the order was placed"
    display_name: Order Date
    format:
      type: date
      date_format: year_month_day
      leading_zeros: true
  - name: customer_name
    expr: orders.customer.c_name
    comment: "The full name of the customer"
    display_name: Customer Name

measures:
  - name: line_net_revenue
    expr: SUM(l_extendedprice * (1 - l_discount))
    comment: "Total revenue after discounts"
    display_name: Line Net Revenue
    format:
      type: currency
      currency_code: USD
      decimal_places:
        type: exact
        places: 2
      abbreviation: compact
  - name: order_lines
    expr: COUNT(l_linenumber)
    comment: "Total count of line items"
    display_name: Order Lines
    format:
      type: number
      decimal_places:
        type: exact
        places: 0
  - name: orders
    expr: COUNT(DISTINCT l_orderkey)
    comment: "Total count of distinct orders"
    display_name: Orders
  - name: avg_order_value
    expr: MEASURE(line_net_revenue) / MEASURE(orders)
    comment: "Average revenue per order"
    display_name: Avg Order Value
  - name: rolling_3_month_revenue
    expr: MEASURE(line_net_revenue)
    window:
      - order: order_date
        semiadditive: last
        range: trailing 3 months
    comment: "Net revenue over a trailing 3-month window"
    display_name: Rolling 3-Month Revenue"""


def build_catalog_prompt(tables: list[TableMeta]) -> str:
    table_descriptions = []
    for t in tables:
        cols = "\n".join(
            f"    {c.name} {c.data_type}{f' -- {c.comment}' if c.comment else ''}"
            for c in t.columns
        )
        constraints = ""
        if t.constraints:
            constraints = "\n  Constraints:\n" + "\n".join(
                f"    {c.constraint_type}: {c.column_name}" for c in t.constraints
            )
        row_info = f" ({t.row_count:,} rows)" if t.row_count is not None else ""
        table_descriptions.append(f"TABLE: {t.name}{row_info}\n  Columns:\n{cols}{constraints}")

    tables_text = "\n\n".join(table_descriptions)

    return f"""You are a data modeling expert. Analyze the following database tables and propose a star schema structure.

IMPORTANT: Table names are schema-qualified as "schema.table" (e.g., "access.audit", "billing.usage").
Cross-schema relationships are expected (e.g., a billing fact referencing a compute dimension).
Use the full schema-qualified name in all responses.

{tables_text}

INSTRUCTIONS:
1. Classify each table as one of: fact, dimension, bridge, staging, skip
2. Identify join relationships between fact and dimension tables (including cross-schema)
3. For each relationship, specify the exact column names to join on
4. Consider row counts: tables with the most rows are likely fact tables
5. Consider column names: columns ending in _id, _key, _code often indicate foreign keys
6. Consider existing constraints if available
7. Tables with very few rows or that appear to be system metadata may be skipped

Respond with ONLY valid JSON in this exact format (no markdown, no code fences):
{{
  "tables": [
    {{"name": "schema.table_name", "role": "fact|dimension|bridge|staging|skip", "reasoning": "brief explanation"}}
  ],
  "relationships": [
    {{
      "fact_table": "schema.fact_table_name",
      "fact_column": "foreign_key_column",
      "dimension_table": "schema.dimension_table_name",
      "dimension_column": "primary_key_column",
      "relationship_type": "many-to-one",
      "reasoning": "brief explanation"
    }}
  ],
  "summary": "Brief overall description of the star schema"
}}"""


def _parse_qualified_name(qualified_name: str) -> tuple[str, str]:
    dot = qualified_name.index(".")
    return qualified_name[:dot], qualified_name[dot + 1 :]


def build_metric_view_prompt(validated_schema: ValidatedStarSchema) -> str:
    proposal = validated_schema.proposal
    validations = validated_schema.validations
    tables_metadata = validated_schema.tables_metadata
    catalog = validated_schema.catalog

    table_details = []
    for t in tables_metadata:
        role = next((pt.role for pt in proposal.tables if pt.name == t.name), "skip")
        if role in ("skip", "staging"):
            continue
        cols = "\n".join(
            f"    {c.name} {c.data_type}{f' -- {c.comment}' if c.comment else ''}"
            for c in t.columns
        )
        row_info = f" ({t.row_count:,} rows)" if t.row_count is not None else ""
        schema, table = _parse_qualified_name(t.name)
        table_details.append(f"TABLE: {catalog}.{schema}.{table} [{role}]{row_info}\n  Columns:\n{cols}")

    tables_text = "\n\n".join(table_details)

    def _fq(name: str) -> str:
        schema, table = _parse_qualified_name(name)
        return f"{catalog}.{schema}.{table}"

    relationships = "\n".join(
        f"  {_fq(v.fact_table)}.{v.fact_column} -> {_fq(v.dimension_table)}.{v.dimension_column} (confidence: {v.confidence}% {v.confidence_label})"
        for v in validations
        if v.confidence_label != "invalid"
    )

    fact_table = next((t for t in proposal.tables if t.role == "fact"), None)
    fact_table_fqn = _fq(fact_table.name) if fact_table else "unknown"

    return f"""You are a Databricks Metric View expert. Generate a Databricks Metric View YAML definition based on the validated star schema below.

REFERENCE EXAMPLE (use this as a template for structure, format types, and YAML syntax):
---
{SAMPLE_METRIC_VIEW_YAML}
---

VALIDATED STAR SCHEMA:

Fact table: {fact_table_fqn}

{tables_text}

Validated Relationships:
{relationships}

INSTRUCTIONS:
1. Output ONLY valid YAML — no markdown fences, no explanation, no comments outside the YAML
2. Set version to 1.1
3. Set source to the fully qualified fact table: {fact_table_fqn}
4. Create a nested joins tree matching the validated relationships. Use `{catalog}.schema.table` as source values
5. For each join, set the "on" clause using the validated column pairs
6. Create dimensions for interesting columns from fact and dimension tables:
   - Use the column's actual expression (e.g., `column_name` for fact columns, `alias.column_name` for joined columns)
   - Reference dimension columns through their join path (e.g., `orders.customer.c_name`)
   - Include display_name, comment, format (date, number, currency, percentage as appropriate), and synonyms
   - Create derived dimensions where useful (e.g., DATE_TRUNC, YEAR, CASE expressions)
7. Create measures with appropriate aggregations:
   - SUM, COUNT, COUNT(DISTINCT), AVG for base measures
   - Use MEASURE() references for derived measures (e.g., `MEASURE(revenue) / MEASURE(orders)`)
   - Use FILTER (WHERE ...) for filtered measures
   - Include window measures where appropriate (trailing periods, current vs previous)
   - Include display_name, comment, format, and synonyms for each measure
8. Be comprehensive — create many useful dimensions and measures that a business analyst would want
9. Ensure all join aliases are consistent between the joins tree and dimension/measure expressions"""
