from typing import Any, Literal

from pydantic import BaseModel

from .. import __version__


class VersionOut(BaseModel):
    version: str

    @classmethod
    def from_metadata(cls):
        return cls(version=__version__)


class RevenueByShipModeItem(BaseModel):
    shipmode: str
    total_revenue: float
    order_count: int


class RevenueByShipModeOut(BaseModel):
    data: list[RevenueByShipModeItem]


class OrdersOverTimeItem(BaseModel):
    ship_date: str
    total_orders: int
    total_revenue: float


class OrdersOverTimeOut(BaseModel):
    data: list[OrdersOverTimeItem]


class DashboardSummary(BaseModel):
    total_revenue: float
    total_orders: int
    avg_discount: float


class DiscountByReturnFlagItem(BaseModel):
    return_flag: str
    avg_discount: float
    avg_tax: float
    item_count: int


class DiscountByReturnFlagOut(BaseModel):
    data: list[DiscountByReturnFlagItem]


class RevenueByStatusItem(BaseModel):
    line_status: str
    total_revenue: float
    order_count: int


class RevenueByStatusOut(BaseModel):
    data: list[RevenueByStatusItem]


class QuantityByShipInstructItem(BaseModel):
    ship_instruct: str
    total_quantity: float
    avg_price: float
    order_count: int


class QuantityByShipInstructOut(BaseModel):
    data: list[QuantityByShipInstructItem]


# Genie Chat Models
class GenieStartConversationIn(BaseModel):
    content: str


class GenieCreateMessageIn(BaseModel):
    conversation_id: str
    content: str


class GenieFeedbackIn(BaseModel):
    conversation_id: str
    message_id: str
    rating: Literal["POSITIVE", "NEGATIVE"]


class GenieAttachmentOut(BaseModel):
    attachment_id: str | None = None
    text_content: str | None = None
    query_description: str | None = None
    query_sql: str | None = None


class GenieMessageOut(BaseModel):
    message_id: str
    conversation_id: str
    content: str
    status: str | None = None
    error: str | None = None
    attachments: list[GenieAttachmentOut] = []
    created_timestamp: int | None = None


class GenieQueryResultOut(BaseModel):
    columns: list[str]
    rows: list[list[Any]]


# Embedded Dashboard Models
class EmbedDashboardOut(BaseModel):
    embed_url: str
    dashboard_id: str


# CRUD Models
class CrudColumnOut(BaseModel):
    name: str
    type: str
    is_primary_key: bool


class CrudRowsOut(BaseModel):
    columns: list[CrudColumnOut]
    rows: list[dict[str, Any]]
    total_count: int
    page: int
    page_size: int


class CrudChangeIn(BaseModel):
    type: Literal["insert", "update", "delete"]
    row: dict[str, Any]
    original: dict[str, Any] | None = None


class ApplyChangesIn(BaseModel):
    changes: list[CrudChangeIn]


class ApplyChangesOut(BaseModel):
    success: bool
    inserted: int
    updated: int
    deleted: int
    errors: list[str]


# Report Builder Models - Catalog Navigation
class CatalogOut(BaseModel):
    name: str


class SchemaOut(BaseModel):
    name: str


class TableInfoOut(BaseModel):
    name: str
    full_name: str


class ColumnInfoOut(BaseModel):
    name: str
    type_text: str
    position: int


class TableColumnsOut(BaseModel):
    table_full_name: str
    columns: list[ColumnInfoOut]


# Report Builder Models - Query Execution
class ReportFilterIn(BaseModel):
    column: str
    operator: Literal["=", "!=", ">", "<", ">=", "<=", "LIKE", "IS NULL", "IS NOT NULL"]
    value: str | None = None


class ReportQueryIn(BaseModel):
    table_full_name: str
    columns: list[str]
    filters: list[ReportFilterIn] | None = None
    sort_by: str | None = None
    sort_direction: Literal["ASC", "DESC"] = "ASC"
    limit: int = 1000
    offset: int = 0


class ReportResultOut(BaseModel):
    columns: list[ColumnInfoOut]
    rows: list[list[Any]]
    total_count: int
    page: int
    page_size: int
    execution_time_ms: float


# Report Builder Models - Subscriptions
class ReportSubscriptionIn(BaseModel):
    report_name: str
    table_full_name: str
    columns: list[str]
    filters: list[ReportFilterIn] | None = None
    email: str
    schedule: Literal["daily", "weekly", "monthly"]


class ReportSubscriptionOut(BaseModel):
    id: str
    report_name: str
    email: str
    schedule: str
    status: Literal["active", "paused", "failed"]
    next_run: str | None = None
    created_at: str


# ============================================================================
# Dashboard Builder Models
# ============================================================================

WidgetType = Literal["bar_chart", "line_chart", "pie_chart", "table", "kpi", "text"]
AggregationType = Literal["SUM", "AVG", "COUNT", "MIN", "MAX", "NONE"]


class WidgetLayoutIn(BaseModel):
    """Layout position for a widget (react-grid-layout format)"""
    x: int
    y: int
    w: int
    h: int


class WidgetDataSourceIn(BaseModel):
    """Configuration for a widget's data source"""
    table_full_name: str
    columns: list[str]
    filters: list[ReportFilterIn] | None = None
    group_by: str | None = None
    aggregation: AggregationType = "NONE"
    aggregation_column: str | None = None
    order_by: str | None = None
    order_direction: Literal["ASC", "DESC"] = "ASC"
    limit: int = 100


class WidgetSpec(BaseModel):
    """Configuration for a dashboard widget"""
    id: str
    type: WidgetType
    title: str
    data_source: WidgetDataSourceIn | None = None  # None for text widgets
    # Chart-specific config
    x_axis: str | None = None
    y_axis: str | None = None
    color_by: str | None = None
    # KPI-specific config
    kpi_column: str | None = None
    kpi_format: str | None = None  # e.g., "$,.2f" or ",.0f"
    kpi_label: str | None = None
    # Text widget content
    text_content: str | None = None
    # Layout position
    layout: WidgetLayoutIn


class DashboardIn(BaseModel):
    """Input model for creating/updating a dashboard"""
    name: str
    description: str | None = None
    widgets: list[WidgetSpec]


class DashboardOut(BaseModel):
    """Output model for a dashboard"""
    id: str
    name: str
    description: str | None = None
    widgets: list[WidgetSpec]
    owner_id: str
    created_at: str
    updated_at: str
    is_template: bool = False


class DashboardListItemOut(BaseModel):
    """Summary info for dashboard listing"""
    id: str
    name: str
    description: str | None = None
    widget_count: int
    owner_id: str
    created_at: str
    updated_at: str
    is_template: bool = False


class WidgetDataOut(BaseModel):
    """Result of executing a widget's query"""
    widget_id: str
    columns: list[ColumnInfoOut]
    rows: list[list[Any]]
    execution_time_ms: float


class ExecuteWidgetIn(BaseModel):
    """Input for executing a single widget's query"""
    widget_id: str
    data_source: WidgetDataSourceIn


# Stored Procedure Models
class StoredProcParamSpec(BaseModel):
    name: str
    label: str
    type: Literal["text", "number", "date", "select"]
    default: str | None = None
    required: bool = False
    options: list[str] | None = None
    placeholder: str | None = None


class AppConfigOut(BaseModel):
    warehouse_id: str | None
    genie_space_id: str | None
    embed_dashboard_id: str | None
    crud_orders_table: str
    dashboard_builder_table: str
    metric_view_default_model: str
    stored_procedures: list[dict[str, str]]


class StoredProcSpec(BaseModel):
    id: str
    name: str
    description: str
    function_name: str
    params: list[StoredProcParamSpec]


class StoredProcExecuteIn(BaseModel):
    proc_id: str
    params: dict[str, Any]


class StoredProcResultOut(BaseModel):
    columns: list[str]
    rows: list[list[Any]]
    row_count: int
    execution_time_ms: float
