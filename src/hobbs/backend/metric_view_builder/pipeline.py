import json
import re
from collections.abc import Generator

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.serving import ChatMessage, ChatMessageRole

from .models import (
    ColumnMeta,
    ConstraintMeta,
    GeneratedMetricView,
    MetricViewJobIn,
    ProposedRelationship,
    StarSchemaProposal,
    TableClassification,
    TableMeta,
    ValidatedJoin,
    ValidatedStarSchema,
)
from .prompts import build_catalog_prompt, build_metric_view_prompt
from .yaml_fixes import fix_metric_view_yaml

SKIP_SCHEMAS = {"information_schema"}
MAX_COLS_PER_GROUP = 200
IDENTIFIER_PATTERN = re.compile(r"^[a-zA-Z0-9_\-. ]+$")


def _escape_id(name: str) -> str:
    if not IDENTIFIER_PATTERN.match(name):
        raise ValueError(f"Invalid identifier: {name}")
    return f"`{name}`"


def _parse_qualified_name(qualified_name: str) -> tuple[str, str]:
    dot = qualified_name.index(".")
    return qualified_name[:dot], qualified_name[dot + 1 :]


def _sse_event(event_type: str, payload: dict) -> str:
    return f"data: {json.dumps({'type': event_type, 'payload': payload})}\n\n"


def _execute_sql(obo_ws: WorkspaceClient, warehouse_id: str, statement: str) -> list[dict]:
    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=statement,
        wait_timeout="50s",
    )
    if result.status and result.status.state and result.status.state.value == "FAILED":
        error_msg = result.status.error.message if result.status.error else "Unknown error"
        raise RuntimeError(f"SQL failed: {error_msg}")

    columns = []
    if result.manifest and result.manifest.schema and result.manifest.schema.columns:
        columns = [col.name or "" for col in result.manifest.schema.columns]

    rows = []
    if result.result and result.result.data_array:
        for row in result.result.data_array:
            obj = {}
            for i, col_name in enumerate(columns):
                obj[col_name] = row[i]
            rows.append(obj)
    return rows


def _call_llm(obo_ws: WorkspaceClient, model: str, prompt: str, max_tokens: int = 16000) -> str:
    response = obo_ws.serving_endpoints.query(
        name=model,
        max_tokens=max_tokens,
        messages=[ChatMessage(role=ChatMessageRole.USER, content=prompt)],
    )
    choices = getattr(response, "choices", None) or []
    if choices and hasattr(choices[0], "message"):
        content = getattr(choices[0].message, "content", None)
        if content:
            return content
    raise RuntimeError("No response from model")


def _repair_json(text: str) -> dict:
    cleaned = re.sub(r"^```(?:json)?\s*\n?", "", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"\n?```\s*$", "", cleaned, flags=re.IGNORECASE)
    cleaned = cleaned.strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        repaired = cleaned
        repaired = re.sub(r',\s*"[^"]*$', "", repaired)
        repaired = re.sub(r",\s*\{[^}]*$", "", repaired)
        repaired = re.sub(r",\s*$", "", repaired)
        opens = len(re.findall(r"[\[{]", repaired))
        closes = len(re.findall(r"[\]}]", repaired))
        for _ in range(opens - closes):
            last_bracket = repaired.rfind("[")
            last_brace = repaired.rfind("{")
            repaired += "]" if last_bracket > last_brace else "}"
        return json.loads(repaired)


def _split_by_fact_table(
    tables: list[TableClassification],
    relationships: list[ProposedRelationship],
) -> list[StarSchemaProposal]:
    fact_tables = [t for t in tables if t.role == "fact"]
    if not fact_tables:
        return []

    active_tables = [t for t in tables if t.role not in ("skip", "staging")]

    if len(fact_tables) == 1:
        active_names = {t.name for t in active_tables}
        active_rels = [
            r for r in relationships
            if r.fact_table in active_names and r.dimension_table in active_names
        ]
        return [StarSchemaProposal(
            tables=active_tables,
            relationships=active_rels,
            summary=f"Star schema centered on {fact_tables[0].name}",
        )]

    results = []
    for fact in fact_tables:
        fact_rels = [r for r in relationships if r.fact_table == fact.name]
        referenced_names = {r.dimension_table for r in fact_rels}

        bridge_tables = [t for t in tables if t.role == "bridge"]
        for bridge in bridge_tables:
            bridge_rels = [
                r for r in relationships
                if (r.fact_table == bridge.name and r.dimension_table in referenced_names)
                or (r.dimension_table == bridge.name and r.fact_table == fact.name)
            ]
            if bridge_rels:
                referenced_names.add(bridge.name)
                for br in bridge_rels:
                    if br.fact_table == bridge.name:
                        referenced_names.add(br.dimension_table)

        sub_tables = [t for t in tables if t.name == fact.name or t.name in referenced_names]
        sub_table_names = {t.name for t in sub_tables}
        sub_rels = [
            r for r in relationships
            if r.fact_table in sub_table_names and r.dimension_table in sub_table_names
        ]
        results.append(StarSchemaProposal(
            tables=sub_tables,
            relationships=sub_rels,
            summary=f"Star schema centered on {fact.name}",
        ))
    return results


def run_pipeline(
    obo_ws: WorkspaceClient,
    warehouse_id: str,
    config: MetricViewJobIn,
) -> Generator[str, None, None]:
    catalog = config.source_catalog

    # Stage 1: Discovery
    yield _sse_event("progress", {"stage": "discovery", "percent": 5, "message": f"Discovering schemas in {catalog} catalog..."})

    schema_rows = _execute_sql(
        obo_ws, warehouse_id,
        f"SELECT DISTINCT table_schema FROM {catalog}.information_schema.columns WHERE table_catalog = '{catalog}' ORDER BY table_schema",
    )
    all_schemas = [r["table_schema"] for r in schema_rows]
    schemas = [s for s in all_schemas if s not in SKIP_SCHEMAS]

    if config.schema_filter:
        schemas = [s for s in schemas if s in config.schema_filter]

    yield _sse_event("progress", {"stage": "discovery", "percent": 10, "message": f"Found {len(schemas)} schemas: {', '.join(schemas[:10])}{'...' if len(schemas) > 10 else ''}"})

    # Stage 2: Metadata
    yield _sse_event("progress", {"stage": "metadata", "percent": 15, "message": "Gathering column metadata..."})

    schema_filter_sql = ", ".join(f"'{s}'" for s in schemas)
    col_rows = _execute_sql(
        obo_ws, warehouse_id,
        f"""SELECT table_schema, table_name, column_name, data_type, comment
            FROM {catalog}.information_schema.columns
            WHERE table_catalog = '{catalog}' AND table_schema IN ({schema_filter_sql})
            ORDER BY table_schema, table_name, ordinal_position""",
    )

    # Constraints (best-effort)
    try:
        con_rows = _execute_sql(
            obo_ws, warehouse_id,
            f"""SELECT tc.table_schema, tc.table_name, tc.constraint_type, tc.constraint_name, kcu.column_name
                FROM {catalog}.information_schema.table_constraints tc
                JOIN {catalog}.information_schema.constraint_column_usage kcu
                  ON tc.constraint_catalog = kcu.constraint_catalog
                  AND tc.constraint_schema = kcu.constraint_schema
                  AND tc.constraint_name = kcu.constraint_name
                WHERE tc.constraint_catalog = '{catalog}' AND tc.table_schema IN ({schema_filter_sql})
                ORDER BY tc.table_schema, tc.table_name""",
        )
    except Exception:
        con_rows = []

    # Build table map
    table_map: dict[str, TableMeta] = {}
    for col in col_rows:
        key = f"{col['table_schema']}.{col['table_name']}"
        if key not in table_map:
            table_map[key] = TableMeta(name=key)
        table_map[key].columns.append(ColumnMeta(
            name=col["column_name"],
            data_type=col["data_type"],
            comment=col.get("comment"),
        ))

    for con in con_rows:
        key = f"{con['table_schema']}.{con['table_name']}"
        if key in table_map:
            table_map[key].constraints.append(ConstraintMeta(
                constraint_name=con["constraint_name"],
                constraint_type=con["constraint_type"],
                column_name=con["column_name"],
            ))

    all_tables = list(table_map.values())
    total_cols = sum(len(t.columns) for t in all_tables)
    yield _sse_event("progress", {"stage": "metadata", "percent": 25, "message": f"Found {len(all_tables)} tables, {total_cols} columns"})

    # Stage 3: Classification
    yield _sse_event("progress", {"stage": "classification", "percent": 25, "message": f"Analyzing tables with LLM ({config.model_serving_endpoint})..."})

    # Group by schema, batch at ~200 columns
    tables_by_schema: dict[str, list[TableMeta]] = {}
    for t in all_tables:
        sch = t.name.split(".")[0]
        tables_by_schema.setdefault(sch, []).append(t)

    schema_groups: list[list[str]] = []
    current_group: list[str] = []
    current_col_count = 0
    for sch, tbls in tables_by_schema.items():
        col_count = sum(len(t.columns) for t in tbls)
        if current_group and current_col_count + col_count > MAX_COLS_PER_GROUP:
            schema_groups.append(current_group)
            current_group = []
            current_col_count = 0
        current_group.append(sch)
        current_col_count += col_count
    if current_group:
        schema_groups.append(current_group)

    merged_proposal = StarSchemaProposal()
    for gi, group in enumerate(schema_groups):
        group_tables = [t for t in all_tables if t.name.split(".")[0] in group]
        pct = 25 + int((gi + 1) / len(schema_groups) * 20)
        yield _sse_event("progress", {"stage": "classification", "percent": pct, "message": f"Group {gi + 1}/{len(schema_groups)} ({', '.join(group)}): {len(group_tables)} tables..."})

        response = _call_llm(obo_ws, config.model_serving_endpoint, build_catalog_prompt(group_tables))
        group_data = _repair_json(response)

        for t in group_data.get("tables", []):
            merged_proposal.tables.append(TableClassification(**t))
        for r in group_data.get("relationships", []):
            merged_proposal.relationships.append(ProposedRelationship(**r))
        summary = group_data.get("summary", "")
        merged_proposal.summary += ("; " if merged_proposal.summary else "") + summary

    fact_count = sum(1 for t in merged_proposal.tables if t.role == "fact")
    dim_count = sum(1 for t in merged_proposal.tables if t.role == "dimension")
    yield _sse_event("progress", {"stage": "classification", "percent": 45, "message": f"Classified: {fact_count} fact, {dim_count} dimension, {len(merged_proposal.relationships)} relationships"})

    # Stage 4: Split by fact table
    yield _sse_event("progress", {"stage": "split", "percent": 47, "message": "Splitting into star schemas..."})
    sub_proposals = _split_by_fact_table(merged_proposal.tables, merged_proposal.relationships)
    yield _sse_event("progress", {"stage": "split", "percent": 50, "message": f"Created {len(sub_proposals)} star schema(s)"})

    # Stage 5: Join validation
    yield _sse_event("progress", {"stage": "validation", "percent": 50, "message": "Validating joins with SQL..."})
    validated_schemas: list[ValidatedStarSchema] = []
    total_rels = sum(len(sp.relationships) for sp in sub_proposals)
    rel_index = 0

    for sp in sub_proposals:
        validations: list[ValidatedJoin] = []
        for rel in sp.relationships:
            rel_index += 1
            pct = 50 + int(rel_index / max(total_rels, 1) * 20)

            f_schema, f_table = _parse_qualified_name(rel.fact_table)
            d_schema, d_table = _parse_qualified_name(rel.dimension_table)
            fact_path = f"{_escape_id(catalog)}.{_escape_id(f_schema)}.{_escape_id(f_table)}"
            dim_path = f"{_escape_id(catalog)}.{_escape_id(d_schema)}.{_escape_id(d_table)}"

            try:
                fact_col = _escape_id(rel.fact_column)
                dim_col = _escape_id(rel.dimension_column)
                sql = f"""
                    WITH fact_sample AS (
                        SELECT * FROM {fact_path} LIMIT 100000
                    ),
                    join_stats AS (
                        SELECT
                            COUNT(*) AS total_joins,
                            COUNT(DISTINCT fact.{fact_col}) AS distinct_fks,
                            COUNT(DISTINCT dim.{dim_col}) AS distinct_pks,
                            SUM(CASE WHEN dim.{dim_col} IS NULL THEN 1 ELSE 0 END) AS orphaned
                        FROM fact_sample fact
                        LEFT JOIN {dim_path} dim
                          ON fact.{fact_col} = dim.{dim_col}
                    )
                    SELECT *,
                        orphaned / NULLIF(total_joins, 0) * 100 AS orphan_rate,
                        total_joins / NULLIF(distinct_fks, 0) AS left_mult,
                        total_joins / NULLIF(distinct_pks, 0) AS right_mult
                    FROM join_stats"""

                rows = _execute_sql(obo_ws, warehouse_id, sql)
                row = rows[0] if rows else {}

                orphan_rate = float(row.get("orphan_rate") or 0)
                total_joins_val = int(row.get("total_joins") or 0)

                if orphan_rate == 0 and total_joins_val > 0:
                    confidence, label = 95, "high"
                elif orphan_rate < 5:
                    confidence, label = 80, "high"
                elif orphan_rate < 20:
                    confidence, label = 50, "medium"
                else:
                    confidence, label = 20, "invalid"

                yield _sse_event("progress", {"stage": "validation", "percent": pct, "message": f"[{rel_index}/{total_rels}] {rel.fact_table} -> {rel.dimension_table}: {confidence}% {label}"})

                validations.append(ValidatedJoin(
                    fact_table=rel.fact_table,
                    fact_column=rel.fact_column,
                    dimension_table=rel.dimension_table,
                    dimension_column=rel.dimension_column,
                    total_joins=total_joins_val,
                    distinct_fks=int(row.get("distinct_fks") or 0),
                    distinct_pks=int(row.get("distinct_pks") or 0),
                    orphaned=int(row.get("orphaned") or 0),
                    orphan_rate=orphan_rate,
                    left_multiplicity=float(row.get("left_mult") or 0),
                    right_multiplicity=float(row.get("right_mult") or 0),
                    confidence=confidence,
                    confidence_label=label,
                ))
            except Exception as e:
                err_msg = str(e)
                yield _sse_event("progress", {"stage": "validation", "percent": pct, "message": f"[{rel_index}/{total_rels}] {rel.fact_table} -> {rel.dimension_table}: ERROR {err_msg[:80]}"})
                validations.append(ValidatedJoin(
                    fact_table=rel.fact_table,
                    fact_column=rel.fact_column,
                    dimension_table=rel.dimension_table,
                    dimension_column=rel.dimension_column,
                    orphan_rate=100,
                    confidence=0,
                    confidence_label="invalid",
                    error=err_msg,
                ))

        sub_table_names = {t.name for t in sp.tables}
        sub_tables = [t for t in all_tables if t.name in sub_table_names]
        validated_schemas.append(ValidatedStarSchema(
            proposal=sp,
            validations=validations,
            tables_metadata=sub_tables,
            catalog=catalog,
        ))

    # Stage 6: YAML generation
    yield _sse_event("progress", {"stage": "generation", "percent": 70, "message": "Generating metric view YAML..."})
    generated: list[GeneratedMetricView] = []

    for vi, vs in enumerate(validated_schemas):
        fact_table = next((t for t in vs.proposal.tables if t.role == "fact"), None)
        if not fact_table:
            continue

        # Treat errored joins as medium confidence rather than invalid
        for v in vs.validations:
            if v.error and v.confidence_label == "invalid":
                v.confidence = 40
                v.confidence_label = "medium"

        pct = 70 + int((vi + 1) / len(validated_schemas) * 20)
        yield _sse_event("progress", {"stage": "generation", "percent": pct, "message": f"Generating YAML for {fact_table.name}..."})

        prompt = build_metric_view_prompt(vs)
        yaml_response = _call_llm(obo_ws, config.model_serving_endpoint, prompt)

        # Strip markdown fences
        yaml_content = re.sub(r"^```(?:ya?ml)?\s*\n?", "", yaml_response, flags=re.IGNORECASE)
        yaml_content = re.sub(r"\n?```\s*$", "", yaml_content, flags=re.IGNORECASE)
        yaml_content = yaml_content.strip()

        # Stage 7: Post-processing
        yaml_content = fix_metric_view_yaml(yaml_content)

        # Count dimensions and measures
        dim_count = yaml_content.count("\n  - name:") if "dimensions:" in yaml_content else 0
        measure_count = 0
        in_measures = False
        for line in yaml_content.split("\n"):
            if line.strip() == "measures:":
                in_measures = True
            elif in_measures and line.startswith("  - name:"):
                measure_count += 1
            elif in_measures and not line.startswith(" ") and line.strip() and line.strip() != "measures:":
                in_measures = False

        safe_name = fact_table.name.replace(".", "_") + "_metrics"
        generated.append(GeneratedMetricView(
            name=safe_name,
            fact_table=fact_table.name,
            yaml_content=yaml_content,
            dimension_count=dim_count,
            measure_count=measure_count,
        ))

    yield _sse_event("progress", {"stage": "post_processing", "percent": 95, "message": f"Post-processing complete. {len(generated)} metric view(s) generated."})

    # Stage 8: Done
    result_payload = [mv.model_dump() for mv in generated]
    yield _sse_event("result", {"metric_views": result_payload})
    yield _sse_event("done", {"total": len(generated)})
