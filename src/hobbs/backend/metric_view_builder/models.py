from typing import Literal

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Input models
# ---------------------------------------------------------------------------

class MetricViewJobIn(BaseModel):
    source_catalog: str = Field(default="system")
    schema_filter: list[str] | None = Field(
        default=None,
        description="If set, only process these schemas. Otherwise all schemas in the catalog.",
    )
    model_serving_endpoint: str = Field(default="databricks-claude-sonnet-4-5")
    deploy_catalog: str = Field(default="main")
    deploy_schema: str = Field(default="system_metrics")


class DeployMetricViewIn(BaseModel):
    metric_view_name: str
    yaml_content: str
    deploy_catalog: str
    deploy_schema: str


class DeployAllMetricViewsIn(BaseModel):
    metric_views: list[DeployMetricViewIn]


# ---------------------------------------------------------------------------
# Internal pipeline models
# ---------------------------------------------------------------------------

TableRole = Literal["fact", "dimension", "bridge", "staging", "skip"]


class ColumnMeta(BaseModel):
    name: str
    data_type: str
    comment: str | None = None


class ConstraintMeta(BaseModel):
    constraint_name: str
    constraint_type: str
    column_name: str


class TableMeta(BaseModel):
    name: str  # schema-qualified: e.g. "access.audit"
    row_count: int | None = None
    columns: list[ColumnMeta] = []
    constraints: list[ConstraintMeta] = []


class TableClassification(BaseModel):
    name: str
    role: TableRole
    reasoning: str


class ProposedRelationship(BaseModel):
    fact_table: str
    fact_column: str
    dimension_table: str
    dimension_column: str
    relationship_type: str
    reasoning: str


class StarSchemaProposal(BaseModel):
    tables: list[TableClassification] = []
    relationships: list[ProposedRelationship] = []
    summary: str = ""


class ValidatedJoin(BaseModel):
    fact_table: str
    fact_column: str
    dimension_table: str
    dimension_column: str
    total_joins: int = 0
    distinct_fks: int = 0
    distinct_pks: int = 0
    orphaned: int = 0
    orphan_rate: float = 0.0
    left_multiplicity: float = 0.0
    right_multiplicity: float = 0.0
    confidence: int = 0
    confidence_label: Literal["high", "medium", "low", "invalid"] = "invalid"
    error: str | None = None


class ValidatedStarSchema(BaseModel):
    proposal: StarSchemaProposal
    validations: list[ValidatedJoin]
    tables_metadata: list[TableMeta]
    catalog: str


# ---------------------------------------------------------------------------
# Output models
# ---------------------------------------------------------------------------

class GeneratedMetricView(BaseModel):
    name: str
    fact_table: str
    yaml_content: str
    dimension_count: int = 0
    measure_count: int = 0


class DeployResultOut(BaseModel):
    name: str
    full_name: str
    success: bool
    error: str | None = None


class ServingEndpointOut(BaseModel):
    name: str
