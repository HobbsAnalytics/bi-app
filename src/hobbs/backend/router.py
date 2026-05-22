from typing import Annotated

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.dashboards import GenieFeedbackRating
from databricks.sdk.service.iam import User as UserOut
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from .._metadata import api_prefix
from .dependencies import get_obo_ws, ConfigDep
from .models import (
    VersionOut,
    RevenueByShipModeItem,
    RevenueByShipModeOut,
    OrdersOverTimeItem,
    OrdersOverTimeOut,
    DashboardSummary,
    DiscountByReturnFlagItem,
    DiscountByReturnFlagOut,
    RevenueByStatusItem,
    RevenueByStatusOut,
    QuantityByShipInstructItem,
    QuantityByShipInstructOut,
    GenieStartConversationIn,
    GenieCreateMessageIn,
    GenieFeedbackIn,
    GenieAttachmentOut,
    GenieMessageOut,
    GenieQueryResultOut,
    EmbedDashboardOut,
    CrudColumnOut,
    CrudRowsOut,
    ApplyChangesIn,
    ApplyChangesOut,
    # Report Builder Models
    CatalogOut,
    SchemaOut,
    TableInfoOut,
    ColumnInfoOut,
    TableColumnsOut,
    ReportQueryIn,
    ReportResultOut,
    # Dashboard Builder Models
    DashboardIn,
    DashboardOut,
    DashboardListItemOut,
    WidgetDataOut,
    ExecuteWidgetIn,
    # App Config
    AppConfigOut,
    # Stored Procedure Models
    StoredProcSpec,
    StoredProcParamSpec,
    StoredProcExecuteIn,
    StoredProcResultOut,
)
from .utils import build_insert_sql, build_update_sql, build_delete_sql, format_sql_value
from . import dashboard_templates
from .metric_view_builder.models import (
    MetricViewJobIn,
    DeployMetricViewIn,
    DeployAllMetricViewsIn,
    DeployResultOut,
    ServingEndpointOut,
)

api = APIRouter(prefix=api_prefix)


def get_warehouse_id(obo_ws: WorkspaceClient, config_warehouse_id: str | None) -> str:
    """Get warehouse ID from config or find first available warehouse."""
    if config_warehouse_id:
        return config_warehouse_id
    warehouses = list(obo_ws.warehouses.list())
    if not warehouses:
        raise HTTPException(status_code=500, detail="No SQL warehouse available")
    for wh in warehouses:
        if wh.state and wh.state.value == "RUNNING" and wh.id:
            return wh.id
    first_id = warehouses[0].id
    if not first_id:
        raise HTTPException(status_code=500, detail="Warehouse has no ID")
    return first_id


@api.get("/version", response_model=VersionOut, operation_id="version")
async def version():
    return VersionOut.from_metadata()


@api.get("/app-config", response_model=AppConfigOut, operation_id="appConfig")
def app_config(config: ConfigDep):
    procs = _get_stored_procs(config)
    return AppConfigOut(
        warehouse_id=config.warehouse_id,
        genie_space_id=config.genie_space_id,
        embed_dashboard_id=config.embed_dashboard_id,
        crud_orders_table=config.crud_orders_table,
        dashboard_builder_table=config.dashboard_builder_table,
        metric_view_default_model=config.metric_view_default_model,
        stored_procedures=[
            {"id": proc.id, "name": proc.name, "function_name": proc.function_name}
            for proc in procs.values()
        ],
    )


@api.get("/current-user", response_model=UserOut, operation_id="currentUser")
def me(obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)]):
    return obo_ws.current_user.me()


@api.get(
    "/dashboard/revenue-by-shipmode",
    response_model=RevenueByShipModeOut,
    operation_id="revenueByShipmode",
)
def get_revenue_by_shipmode(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get total revenue aggregated by ship mode for bar chart."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                l_shipmode as shipmode,
                SUM(l_extendedprice * (1 - l_discount)) as total_revenue,
                COUNT(*) as order_count
            FROM samples.tpch.lineitem
            GROUP BY l_shipmode
            ORDER BY total_revenue DESC
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        return RevenueByShipModeOut(data=[])

    data = [
        RevenueByShipModeItem(
            shipmode=row[0],
            total_revenue=float(row[1]),
            order_count=int(row[2]),
        )
        for row in statement.result.data_array
    ]
    return RevenueByShipModeOut(data=data)


@api.get(
    "/dashboard/orders-over-time",
    response_model=OrdersOverTimeOut,
    operation_id="ordersOverTime",
)
def get_orders_over_time(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get orders and revenue over time for line chart."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                DATE_TRUNC('month', l_shipdate) as ship_date,
                COUNT(*) as total_orders,
                SUM(l_extendedprice * (1 - l_discount)) as total_revenue
            FROM samples.tpch.lineitem
            GROUP BY 1
            ORDER BY ship_date ASC
            LIMIT 100
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        return OrdersOverTimeOut(data=[])

    data = [
        OrdersOverTimeItem(
            ship_date=str(row[0]),
            total_orders=int(row[1]),
            total_revenue=float(row[2]),
        )
        for row in statement.result.data_array
    ]
    return OrdersOverTimeOut(data=data)


@api.get(
    "/dashboard/summary",
    response_model=DashboardSummary,
    operation_id="dashboardSummary",
)
def get_dashboard_summary(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get summary statistics for dashboard header."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                SUM(l_extendedprice * (1 - l_discount)) as total_revenue,
                COUNT(*) as total_orders,
                AVG(l_discount) as avg_discount
            FROM samples.tpch.lineitem
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        raise HTTPException(status_code=500, detail="Failed to fetch dashboard summary")

    row = statement.result.data_array[0]
    return DashboardSummary(
        total_revenue=float(row[0]),
        total_orders=int(row[1]),
        avg_discount=float(row[2]),
    )


@api.get(
    "/dashboard/discount-by-returnflag",
    response_model=DiscountByReturnFlagOut,
    operation_id="discountByReturnflag",
)
def get_discount_by_returnflag(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get average discount and tax grouped by return flag."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                l_returnflag as return_flag,
                AVG(l_discount) as avg_discount,
                AVG(l_tax) as avg_tax,
                COUNT(*) as item_count
            FROM samples.tpch.lineitem
            GROUP BY l_returnflag
            ORDER BY l_returnflag
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        return DiscountByReturnFlagOut(data=[])

    data = [
        DiscountByReturnFlagItem(
            return_flag=row[0],
            avg_discount=float(row[1]),
            avg_tax=float(row[2]),
            item_count=int(row[3]),
        )
        for row in statement.result.data_array
    ]
    return DiscountByReturnFlagOut(data=data)


@api.get(
    "/dashboard/revenue-by-status",
    response_model=RevenueByStatusOut,
    operation_id="revenueByStatus",
)
def get_revenue_by_status(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get revenue breakdown by line status (Open vs Fulfilled)."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                l_linestatus as line_status,
                SUM(l_extendedprice * (1 - l_discount)) as total_revenue,
                COUNT(*) as order_count
            FROM samples.tpch.lineitem
            GROUP BY l_linestatus
            ORDER BY total_revenue DESC
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        return RevenueByStatusOut(data=[])

    data = [
        RevenueByStatusItem(
            line_status=row[0],
            total_revenue=float(row[1]),
            order_count=int(row[2]),
        )
        for row in statement.result.data_array
    ]
    return RevenueByStatusOut(data=data)


@api.get(
    "/dashboard/quantity-by-shipinstruct",
    response_model=QuantityByShipInstructOut,
    operation_id="quantityByShipinstruct",
)
def get_quantity_by_shipinstruct(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get total quantity and average price by ship instruction type."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="""
            SELECT
                l_shipinstruct as ship_instruct,
                SUM(l_quantity) as total_quantity,
                AVG(l_extendedprice) as avg_price,
                COUNT(*) as order_count
            FROM samples.tpch.lineitem
            GROUP BY l_shipinstruct
            ORDER BY total_quantity DESC
        """,
        wait_timeout="30s",
    )
    if not statement.result or not statement.result.data_array:
        return QuantityByShipInstructOut(data=[])

    data = [
        QuantityByShipInstructItem(
            ship_instruct=row[0],
            total_quantity=float(row[1]),
            avg_price=float(row[2]),
            order_count=int(row[3]),
        )
        for row in statement.result.data_array
    ]
    return QuantityByShipInstructOut(data=data)


def _convert_genie_message(msg) -> GenieMessageOut:
    """Convert SDK GenieMessage to our response model."""
    attachments = []
    if msg.attachments:
        for att in msg.attachments:
            attachments.append(
                GenieAttachmentOut(
                    attachment_id=att.attachment_id,
                    text_content=att.text.content if att.text else None,
                    query_description=att.query.description if att.query else None,
                    query_sql=att.query.query if att.query else None,
                )
            )
    return GenieMessageOut(
        message_id=msg.message_id or msg.id or "",
        conversation_id=msg.conversation_id,
        content=msg.content or "",
        status=msg.status.value if msg.status else None,
        error=msg.error.error if msg.error else None,
        attachments=attachments,
        created_timestamp=msg.created_timestamp,
    )


@api.post("/genie/start", response_model=GenieMessageOut, operation_id="genieStartConversation")
def genie_start_conversation(
    body: GenieStartConversationIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Start a new Genie conversation."""
    if not config.genie_space_id:
        raise HTTPException(status_code=400, detail="Genie space ID not configured")

    msg = obo_ws.genie.start_conversation_and_wait(
        space_id=config.genie_space_id,
        content=body.content,
    )
    return _convert_genie_message(msg)


@api.post("/genie/message", response_model=GenieMessageOut, operation_id="genieCreateMessage")
def genie_create_message(
    body: GenieCreateMessageIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Continue an existing Genie conversation."""
    if not config.genie_space_id:
        raise HTTPException(status_code=400, detail="Genie space ID not configured")

    msg = obo_ws.genie.create_message_and_wait(
        space_id=config.genie_space_id,
        conversation_id=body.conversation_id,
        content=body.content,
    )
    return _convert_genie_message(msg)


@api.post("/genie/feedback", operation_id="genieSendFeedback")
def genie_send_feedback(
    body: GenieFeedbackIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Send feedback on a Genie message."""
    if not config.genie_space_id:
        raise HTTPException(status_code=400, detail="Genie space ID not configured")

    rating = GenieFeedbackRating.POSITIVE if body.rating == "POSITIVE" else GenieFeedbackRating.NEGATIVE
    obo_ws.genie.send_message_feedback(
        space_id=config.genie_space_id,
        conversation_id=body.conversation_id,
        message_id=body.message_id,
        rating=rating,
    )
    return {"status": "ok"}


@api.get(
    "/genie/query-result/{conversation_id}/{message_id}",
    response_model=GenieQueryResultOut,
    operation_id="genieGetQueryResult",
)
def genie_get_query_result(
    conversation_id: str,
    message_id: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get the query result for a Genie message."""
    if not config.genie_space_id:
        raise HTTPException(status_code=400, detail="Genie space ID not configured")

    result = obo_ws.genie.get_message_query_result(
        space_id=config.genie_space_id,
        conversation_id=conversation_id,
        message_id=message_id,
    )

    columns = []
    rows = []

    if result.statement_response and result.statement_response.manifest:
        manifest = result.statement_response.manifest
        if manifest.schema and manifest.schema.columns:
            columns = [col.name or "" for col in manifest.schema.columns]

    if result.statement_response:
        sr = result.statement_response
        # Try to get data from result.data_array first
        if sr.result and sr.result.data_array:
            rows = [list(row) for row in sr.result.data_array]
        elif sr.statement_id:
            # Genie API may not return inline data - fetch via statement execution
            stmt_result = obo_ws.statement_execution.get_statement_result_chunk_n(
                statement_id=sr.statement_id,
                chunk_index=0,
            )
            if stmt_result.data_array:
                rows = [list(row) for row in stmt_result.data_array]

    return GenieQueryResultOut(columns=columns, rows=rows)


@api.get(
    "/embed-dashboard",
    response_model=EmbedDashboardOut,
    operation_id="getEmbedDashboard",
)
def get_embed_dashboard(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get the embed URL for the configured dashboard."""
    if not config.embed_dashboard_id:
        raise HTTPException(status_code=400, detail="Embed dashboard ID not configured")

    # Get the workspace host from the client config
    host = obo_ws.config.host
    if not host:
        raise HTTPException(status_code=500, detail="Could not determine workspace host")

    # Remove trailing slash if present
    host = host.rstrip("/")

    embed_url = f"{host}/embed/dashboardsv3/{config.embed_dashboard_id}"

    return EmbedDashboardOut(
        embed_url=embed_url,
        dashboard_id=config.embed_dashboard_id,
    )


# Stored Procedure Registry — specs are relative to `config.stored_procs_schema`.
# When that env var is unset, the registry is empty and the Stored Procedure page
# shows no entries. See README "Template Configuration" for the CREATE FUNCTION SQL.
_TPCH_NATIONS = [
    "ALGERIA", "ARGENTINA", "BRAZIL", "CANADA", "CHINA", "EGYPT",
    "ETHIOPIA", "FRANCE", "GERMANY", "INDIA", "INDONESIA", "IRAN",
    "IRAQ", "JAPAN", "JORDAN", "KENYA", "MOROCCO", "MOZAMBIQUE",
    "PERU", "ROMANIA", "RUSSIA", "SAUDI ARABIA", "UNITED KINGDOM",
    "UNITED STATES", "VIETNAM",
]


def _get_stored_procs(config) -> dict[str, StoredProcSpec]:
    """Return the registered stored procedures scoped to config.stored_procs_schema.

    Returns an empty dict when stored_procs_schema is unset (template default),
    which hides the Stored Procedure page.
    """
    schema = config.stored_procs_schema
    if not schema:
        return {}

    return {
        "analyze_orders": StoredProcSpec(
            id="analyze_orders",
            name="Order Analysis",
            description="Analyze TPC-H order data by ship mode, date range, and minimum revenue threshold.",
            function_name=f"{schema}.analyze_orders_proc",
            params=[
                StoredProcParamSpec(name="ship_mode", label="Ship Mode", type="select",
                                    options=["AIR", "FOB", "MAIL", "RAIL", "REG AIR", "SHIP", "TRUCK"],
                                    placeholder="All modes"),
                StoredProcParamSpec(name="min_order_date", label="Min Order Date", type="date", default="1995-01-01"),
                StoredProcParamSpec(name="max_order_date", label="Max Order Date", type="date", default="1995-12-31"),
                StoredProcParamSpec(name="min_revenue", label="Min Revenue ($)", type="number", default="10000"),
            ],
        ),
        "customer_revenue": StoredProcSpec(
            id="customer_revenue",
            name="Customer Revenue Summary",
            description="Customer-level revenue analysis with filtering by nation, balance, and market segment.",
            function_name=f"{schema}.customer_revenue_proc",
            params=[
                StoredProcParamSpec(name="nation_name", label="Nation", type="select",
                                    options=_TPCH_NATIONS, placeholder="All nations"),
                StoredProcParamSpec(name="min_account_balance", label="Min Account Balance ($)", type="number", default="0"),
                StoredProcParamSpec(name="market_segment", label="Market Segment", type="select",
                                    options=["AUTOMOBILE", "BUILDING", "FURNITURE", "HOUSEHOLD", "MACHINERY"],
                                    placeholder="All segments"),
            ],
        ),
        "supplier_performance": StoredProcSpec(
            id="supplier_performance",
            name="Supplier Performance",
            description="Supplier metrics including supply value, part counts, and availability by nation.",
            function_name=f"{schema}.supplier_performance_proc",
            params=[
                StoredProcParamSpec(name="nation_name", label="Nation", type="select",
                                    options=_TPCH_NATIONS, placeholder="All nations"),
                StoredProcParamSpec(name="min_supply_cost", label="Min Supply Cost ($)", type="number", default="0"),
                StoredProcParamSpec(name="part_type_contains", label="Part Type Contains", type="text",
                                    placeholder="e.g. BRASS, STEEL"),
            ],
        ),
    }


def _format_proc_param(value: str | None, param_spec: StoredProcParamSpec) -> str:
    """Format a parameter value for SQL based on its type."""
    if value is None or value == "":
        return "NULL"
    if param_spec.type in ("text", "date", "select"):
        safe = value.replace("'", "''")
        return f"'{safe}'"
    return str(value)


@api.get(
    "/stored-procs",
    response_model=list[StoredProcSpec],
    operation_id="listStoredProcs",
)
def list_stored_procs(config: ConfigDep):
    """List all available stored procedures (empty when HOBBS_STORED_PROCS_SCHEMA is unset)."""
    return list(_get_stored_procs(config).values())


@api.post(
    "/stored-procs/execute",
    response_model=StoredProcResultOut,
    operation_id="executeStoredProc",
)
def execute_stored_proc(
    body: StoredProcExecuteIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Execute a stored procedure by ID with user-provided parameters."""
    import time

    proc = _get_stored_procs(config).get(body.proc_id)
    if not proc:
        raise HTTPException(status_code=404, detail=f"Stored procedure '{body.proc_id}' not found")

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)

    # Build SQL call from the parameter specs
    sql_params = []
    for param_spec in proc.params:
        raw_value = body.params.get(param_spec.name)
        sql_params.append(_format_proc_param(raw_value, param_spec))

    sql = f"CALL {proc.function_name}({', '.join(sql_params)})"

    start = time.time()
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=sql,
        wait_timeout="50s",
    )
    elapsed = (time.time() - start) * 1000

    columns = [
        col.name for col in (statement.manifest.schema.columns if statement.manifest and statement.manifest.schema else [])
    ]
    rows = statement.result.data_array if statement.result and statement.result.data_array else []

    return StoredProcResultOut(
        columns=columns,
        rows=rows,
        row_count=len(rows),
        execution_time_ms=round(elapsed, 1),
    )


# CRUD Endpoints for Orders Table
ORDERS_PK_COLS = ["o_orderkey"]
ORDERS_COLUMNS = [
    CrudColumnOut(name="o_orderkey", type="BIGINT", is_primary_key=True),
    CrudColumnOut(name="o_custkey", type="BIGINT", is_primary_key=False),
    CrudColumnOut(name="o_orderstatus", type="STRING", is_primary_key=False),
    CrudColumnOut(name="o_totalprice", type="DECIMAL", is_primary_key=False),
    CrudColumnOut(name="o_orderdate", type="DATE", is_primary_key=False),
    CrudColumnOut(name="o_orderpriority", type="STRING", is_primary_key=False),
    CrudColumnOut(name="o_clerk", type="STRING", is_primary_key=False),
    CrudColumnOut(name="o_shippriority", type="INT", is_primary_key=False),
    CrudColumnOut(name="o_comment", type="STRING", is_primary_key=False),
]


@api.get(
    "/crud/orders",
    response_model=CrudRowsOut,
    operation_id="getCrudOrders",
)
def get_crud_orders(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
    page: int = 0,
    page_size: int = 100,
):
    """Get paginated orders data for CRUD operations."""
    if not config.crud_orders_table:
        raise HTTPException(status_code=400, detail="CRUD orders table not configured")

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.crud_orders_table

    # Get total count
    count_stmt = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"SELECT COUNT(*) FROM {table}",
        wait_timeout="30s",
    )
    total_count = 0
    if count_stmt.result and count_stmt.result.data_array:
        total_count = int(count_stmt.result.data_array[0][0])

    # Get paginated data
    offset = page * page_size
    col_names = ", ".join(col.name for col in ORDERS_COLUMNS)
    statement = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"""
            SELECT {col_names}
            FROM {table}
            ORDER BY o_orderkey
            LIMIT {page_size}
            OFFSET {offset}
        """,
        wait_timeout="30s",
    )

    rows = []
    if statement.result and statement.result.data_array:
        for data_row in statement.result.data_array:
            row_dict = {}
            for i, col in enumerate(ORDERS_COLUMNS):
                value = data_row[i]
                # Convert to appropriate Python types
                if value is not None:
                    if col.type == "BIGINT" or col.type == "INT":
                        value = int(value)
                    elif col.type == "DECIMAL":
                        value = float(value)
                    else:
                        value = str(value)
                row_dict[col.name] = value
            rows.append(row_dict)

    return CrudRowsOut(
        columns=ORDERS_COLUMNS,
        rows=rows,
        total_count=total_count,
        page=page,
        page_size=page_size,
    )


@api.post(
    "/crud/orders/apply-changes",
    response_model=ApplyChangesOut,
    operation_id="applyCrudOrdersChanges",
)
def apply_crud_orders_changes(
    body: ApplyChangesIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Apply batch changes (insert, update, delete) to orders table."""
    if not config.crud_orders_table:
        raise HTTPException(status_code=400, detail="CRUD orders table not configured")

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.crud_orders_table

    inserted = 0
    updated = 0
    deleted = 0
    errors = []

    # Process in order: deletes first, then updates, then inserts
    deletes = [c for c in body.changes if c.type == "delete"]
    updates = [c for c in body.changes if c.type == "update"]
    inserts = [c for c in body.changes if c.type == "insert"]

    # Process deletes
    for change in deletes:
        try:
            original = change.original or change.row
            sql = build_delete_sql(table, original, ORDERS_PK_COLS)
            obo_ws.statement_execution.execute_statement(
                warehouse_id=warehouse_id,
                statement=sql,
                wait_timeout="30s",
            )
            deleted += 1
        except Exception as e:
            errors.append(f"Delete failed: {str(e)}")

    # Process updates
    for change in updates:
        try:
            if not change.original:
                errors.append("Update requires original row data")
                continue
            sql = build_update_sql(table, change.row, change.original, ORDERS_PK_COLS)
            obo_ws.statement_execution.execute_statement(
                warehouse_id=warehouse_id,
                statement=sql,
                wait_timeout="30s",
            )
            updated += 1
        except Exception as e:
            errors.append(f"Update failed: {str(e)}")

    # Process inserts
    for change in inserts:
        try:
            sql = build_insert_sql(table, change.row)
            obo_ws.statement_execution.execute_statement(
                warehouse_id=warehouse_id,
                statement=sql,
                wait_timeout="30s",
            )
            inserted += 1
        except Exception as e:
            errors.append(f"Insert failed: {str(e)}")

    return ApplyChangesOut(
        success=len(errors) == 0,
        inserted=inserted,
        updated=updated,
        deleted=deleted,
        errors=errors,
    )


# ============================================================================
# Report Builder Endpoints
# ============================================================================


@api.get(
    "/report-builder/catalogs",
    response_model=list[CatalogOut],
    operation_id="listCatalogs",
)
def list_catalogs(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """List all catalogs the user has access to (via SQL to avoid unity-catalog scope)."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    stmt = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement="SHOW CATALOGS",
        wait_timeout="30s",
    )
    catalogs = []
    if stmt.result and stmt.result.data_array:
        for row in stmt.result.data_array:
            if row[0]:
                catalogs.append(CatalogOut(name=row[0]))
    return catalogs


@api.get(
    "/report-builder/catalogs/{catalog_name}/schemas",
    response_model=list[SchemaOut],
    operation_id="listSchemas",
)
def list_schemas(
    catalog_name: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """List schemas in a catalog (via SQL to avoid unity-catalog scope)."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    safe_catalog = catalog_name.replace("`", "``")
    stmt = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"SHOW SCHEMAS IN `{safe_catalog}`",
        wait_timeout="30s",
    )
    schemas = []
    if stmt.result and stmt.result.data_array:
        for row in stmt.result.data_array:
            if row[0]:
                schemas.append(SchemaOut(name=row[0]))
    return schemas


@api.get(
    "/report-builder/catalogs/{catalog_name}/schemas/{schema_name}/tables",
    response_model=list[TableInfoOut],
    operation_id="listTables",
)
def list_tables(
    catalog_name: str,
    schema_name: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """List tables in a schema (via SQL to avoid unity-catalog scope)."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    safe_catalog = catalog_name.replace("`", "``")
    safe_schema = schema_name.replace("`", "``")
    stmt = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"SHOW TABLES IN `{safe_catalog}`.`{safe_schema}`",
        wait_timeout="30s",
    )
    tables = []
    if stmt.result and stmt.result.data_array:
        for row in stmt.result.data_array:
            # SHOW TABLES returns: database, tableName, isTemporary
            tbl_name = row[1] if len(row) > 1 else row[0]
            if tbl_name:
                tables.append(
                    TableInfoOut(
                        name=tbl_name,
                        full_name=f"{catalog_name}.{schema_name}.{tbl_name}",
                    )
                )
    return tables


@api.get(
    "/report-builder/table-columns",
    response_model=TableColumnsOut,
    operation_id="getTableColumns",
)
def get_table_columns(
    table_full_name: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get column information for a table (via SQL to avoid unity-catalog scope)."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    safe_name = table_full_name.replace("`", "``")
    parts = safe_name.split(".")
    if len(parts) == 3:
        qualified = f"`{parts[0]}`.`{parts[1]}`.`{parts[2]}`"
    else:
        qualified = safe_name
    stmt = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"DESCRIBE TABLE {qualified}",
        wait_timeout="30s",
    )
    columns = []
    if stmt.result and stmt.result.data_array:
        for idx, row in enumerate(stmt.result.data_array):
            col_name = row[0] if row[0] else ""
            col_type = row[1] if len(row) > 1 and row[1] else "UNKNOWN"
            # DESCRIBE TABLE returns partition info after blank line; skip those
            if col_name == "" or col_name.startswith("#"):
                break
            columns.append(
                ColumnInfoOut(
                    name=col_name,
                    type_text=col_type,
                    position=idx,
                )
            )
    return TableColumnsOut(table_full_name=table_full_name, columns=columns)


@api.post(
    "/report-builder/execute",
    response_model=ReportResultOut,
    operation_id="executeReport",
)
def execute_report(
    body: ReportQueryIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Execute a report query and return results."""
    import time

    start_time = time.time()

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)

    # Build column list
    columns_sql = ", ".join(body.columns)

    # Build WHERE clause from filters
    where_clauses = []
    if body.filters:
        for f in body.filters:
            if f.operator in ("IS NULL", "IS NOT NULL"):
                where_clauses.append(f"{f.column} {f.operator}")
            elif f.operator == "LIKE":
                escaped = f.value.replace("'", "''") if f.value else ""
                where_clauses.append(f"{f.column} LIKE '%{escaped}%'")
            else:
                escaped = format_sql_value(f.value)
                where_clauses.append(f"{f.column} {f.operator} {escaped}")

    where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

    # Build ORDER BY
    order_sql = ""
    if body.sort_by:
        order_sql = f"ORDER BY {body.sort_by} {body.sort_direction}"

    # Execute count query first
    count_sql = f"SELECT COUNT(*) FROM {body.table_full_name} {where_sql}"
    count_result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=count_sql,
        wait_timeout="30s",
    )
    total_count = 0
    if count_result.result and count_result.result.data_array:
        total_count = int(count_result.result.data_array[0][0])

    # Execute data query
    data_sql = f"""
        SELECT {columns_sql}
        FROM {body.table_full_name}
        {where_sql}
        {order_sql}
        LIMIT {body.limit}
        OFFSET {body.offset}
    """

    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=data_sql,
        wait_timeout="50s",
    )

    rows: list[list] = []
    column_info: list[ColumnInfoOut] = []

    if result.manifest and result.manifest.schema and result.manifest.schema.columns:
        column_info = [
            ColumnInfoOut(
                name=col.name or "",
                type_text=col.type_text or "UNKNOWN",
                position=idx,
            )
            for idx, col in enumerate(result.manifest.schema.columns)
        ]

    if result.result and result.result.data_array:
        rows = [list(row) for row in result.result.data_array]

    execution_time = (time.time() - start_time) * 1000

    return ReportResultOut(
        columns=column_info,
        rows=rows,
        total_count=total_count,
        page=body.offset // body.limit if body.limit > 0 else 0,
        page_size=body.limit,
        execution_time_ms=execution_time,
    )


# ============================================================================
# Dashboard Builder Endpoints
# ============================================================================


def _check_statement_result(result, operation: str = "SQL"):
    """Check statement execution result and raise HTTPException on error."""
    from databricks.sdk.service.sql import StatementState
    if result.status and result.status.state == StatementState.FAILED:
        error_msg = result.status.error.message if result.status.error else "Unknown error"
        raise HTTPException(status_code=500, detail=f"{operation} failed: {error_msg}")


def _ensure_dashboard_table_exists(obo_ws: WorkspaceClient, warehouse_id: str, table_name: str):
    """Create the dashboard storage table if it doesn't exist."""
    create_sql = f"""
        CREATE TABLE IF NOT EXISTS {table_name} (
            id STRING,
            name STRING,
            description STRING,
            widgets STRING,
            owner_id STRING,
            created_at TIMESTAMP,
            updated_at TIMESTAMP
        )
    """
    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=create_sql,
        wait_timeout="30s",
    )
    _check_statement_result(result, "Create table")


@api.get(
    "/dashboard-builder/dashboards",
    response_model=list[DashboardListItemOut],
    operation_id="listCustomDashboards",
)
def list_custom_dashboards(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """List all dashboards for the current user, with built-in templates prepended."""
    import json

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.dashboard_builder_table

    _ensure_dashboard_table_exists(obo_ws, warehouse_id, table)

    # Get current user ID
    current_user = obo_ws.current_user.me()
    user_id = current_user.id or ""

    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"""
            SELECT id, name, description, widgets, owner_id,
                   CAST(created_at AS STRING), CAST(updated_at AS STRING)
            FROM {table}
            WHERE owner_id = '{user_id}'
            ORDER BY updated_at DESC
        """,
        wait_timeout="30s",
    )

    # Built-in templates appear first so they're discoverable for new users.
    dashboards: list[DashboardListItemOut] = [
        DashboardListItemOut(
            id=t.id,
            name=t.name,
            description=t.description,
            widget_count=len(t.widgets),
            owner_id=t.owner_id,
            created_at=t.created_at,
            updated_at=t.updated_at,
            is_template=True,
        )
        for t in dashboard_templates.list_templates()
    ]

    if result.result and result.result.data_array:
        for row in result.result.data_array:
            widgets_json = row[3] or "[]"
            widgets = json.loads(widgets_json)
            dashboards.append(
                DashboardListItemOut(
                    id=row[0],
                    name=row[1],
                    description=row[2],
                    widget_count=len(widgets),
                    owner_id=row[4],
                    created_at=row[5] or "",
                    updated_at=row[6] or "",
                )
            )

    return dashboards


@api.post(
    "/dashboard-builder/dashboards",
    response_model=DashboardOut,
    operation_id="createCustomDashboard",
)
def create_custom_dashboard(
    body: DashboardIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Create a new dashboard."""
    import json
    import uuid
    from datetime import datetime

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.dashboard_builder_table

    _ensure_dashboard_table_exists(obo_ws, warehouse_id, table)

    current_user = obo_ws.current_user.me()
    user_id = current_user.id or ""

    dashboard_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    widgets_json = json.dumps([w.model_dump() for w in body.widgets])
    # Escape single quotes in JSON
    widgets_json_escaped = widgets_json.replace("'", "''")
    description_escaped = (body.description or "").replace("'", "''")
    name_escaped = body.name.replace("'", "''")

    insert_sql = f"""
        INSERT INTO {table} (id, name, description, widgets, owner_id, created_at, updated_at)
        VALUES (
            '{dashboard_id}',
            '{name_escaped}',
            '{description_escaped}',
            '{widgets_json_escaped}',
            '{user_id}',
            TIMESTAMP '{now}',
            TIMESTAMP '{now}'
        )
    """
    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=insert_sql,
        wait_timeout="30s",
    )
    _check_statement_result(result, "Insert dashboard")

    return DashboardOut(
        id=dashboard_id,
        name=body.name,
        description=body.description,
        widgets=body.widgets,
        owner_id=user_id,
        created_at=now,
        updated_at=now,
    )


@api.get(
    "/dashboard-builder/dashboards/{dashboard_id}",
    response_model=DashboardOut,
    operation_id="getCustomDashboard",
)
def get_custom_dashboard(
    dashboard_id: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Get a dashboard by ID. Built-in template IDs are served from code."""
    import json

    if dashboard_templates.is_template_id(dashboard_id):
        template = dashboard_templates.get_template(dashboard_id)
        if template is None:
            raise HTTPException(status_code=404, detail="Template not found")
        template.is_template = True
        return template

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.dashboard_builder_table

    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"""
            SELECT id, name, description, widgets, owner_id,
                   CAST(created_at AS STRING), CAST(updated_at AS STRING)
            FROM {table}
            WHERE id = '{dashboard_id}'
        """,
        wait_timeout="30s",
    )

    if not result.result or not result.result.data_array:
        raise HTTPException(status_code=404, detail="Dashboard not found")

    row = result.result.data_array[0]
    widgets_json = row[3] or "[]"
    from .models import WidgetSpec
    widgets_data = json.loads(widgets_json)
    widgets = [WidgetSpec(**w) for w in widgets_data]

    return DashboardOut(
        id=row[0],
        name=row[1],
        description=row[2],
        widgets=widgets,
        owner_id=row[4],
        created_at=row[5] or "",
        updated_at=row[6] or "",
    )


@api.put(
    "/dashboard-builder/dashboards/{dashboard_id}",
    response_model=DashboardOut,
    operation_id="updateCustomDashboard",
)
def update_custom_dashboard(
    dashboard_id: str,
    body: DashboardIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Update an existing dashboard. Templates are read-only."""
    import json
    from datetime import datetime

    if dashboard_templates.is_template_id(dashboard_id):
        raise HTTPException(status_code=400, detail="Templates are read-only. Save a copy to edit.")

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.dashboard_builder_table

    # Verify dashboard exists and get owner_id
    existing = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"""
            SELECT owner_id, CAST(created_at AS STRING)
            FROM {table}
            WHERE id = '{dashboard_id}'
        """,
        wait_timeout="30s",
    )

    if not existing.result or not existing.result.data_array:
        raise HTTPException(status_code=404, detail="Dashboard not found")

    owner_id = existing.result.data_array[0][0]
    created_at = existing.result.data_array[0][1]

    now = datetime.utcnow().isoformat()
    widgets_json = json.dumps([w.model_dump() for w in body.widgets])
    widgets_json_escaped = widgets_json.replace("'", "''")
    description_escaped = (body.description or "").replace("'", "''")
    name_escaped = body.name.replace("'", "''")

    update_sql = f"""
        UPDATE {table}
        SET name = '{name_escaped}',
            description = '{description_escaped}',
            widgets = '{widgets_json_escaped}',
            updated_at = TIMESTAMP '{now}'
        WHERE id = '{dashboard_id}'
    """
    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=update_sql,
        wait_timeout="30s",
    )
    _check_statement_result(result, "Update dashboard")

    return DashboardOut(
        id=dashboard_id,
        name=body.name,
        description=body.description,
        widgets=body.widgets,
        owner_id=owner_id,
        created_at=created_at or "",
        updated_at=now,
    )


@api.delete(
    "/dashboard-builder/dashboards/{dashboard_id}",
    operation_id="deleteCustomDashboard",
)
def delete_custom_dashboard(
    dashboard_id: str,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Delete a dashboard. Templates cannot be deleted."""
    if dashboard_templates.is_template_id(dashboard_id):
        raise HTTPException(status_code=400, detail="Templates cannot be deleted.")

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    table = config.dashboard_builder_table

    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=f"DELETE FROM {table} WHERE id = '{dashboard_id}'",
        wait_timeout="30s",
    )
    _check_statement_result(result, "Delete dashboard")

    return {"status": "ok"}


@api.post(
    "/dashboard-builder/execute-widget",
    response_model=WidgetDataOut,
    operation_id="executeWidgetQuery",
)
def execute_widget_query(
    body: ExecuteWidgetIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Execute a widget's data query."""
    import time

    start_time = time.time()
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    ds = body.data_source

    # Build SELECT clause with optional aggregation
    if ds.aggregation != "NONE" and ds.aggregation_column and ds.group_by:
        # Aggregation query
        select_cols = [ds.group_by, f"{ds.aggregation}({ds.aggregation_column}) as value"]
        columns_sql = ", ".join(select_cols)
        group_sql = f"GROUP BY {ds.group_by}"
    else:
        # Simple query
        columns_sql = ", ".join(ds.columns)
        group_sql = ""

    # Build WHERE clause
    where_clauses = []
    if ds.filters:
        for f in ds.filters:
            if f.operator in ("IS NULL", "IS NOT NULL"):
                where_clauses.append(f"{f.column} {f.operator}")
            elif f.operator == "LIKE":
                escaped = f.value.replace("'", "''") if f.value else ""
                where_clauses.append(f"{f.column} LIKE '%{escaped}%'")
            else:
                escaped = format_sql_value(f.value)
                where_clauses.append(f"{f.column} {f.operator} {escaped}")
    where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

    # Build ORDER BY
    order_sql = ""
    if ds.order_by:
        order_sql = f"ORDER BY {ds.order_by} {ds.order_direction}"

    # Build full query
    data_sql = f"""
        SELECT {columns_sql}
        FROM {ds.table_full_name}
        {where_sql}
        {group_sql}
        {order_sql}
        LIMIT {ds.limit}
    """

    result = obo_ws.statement_execution.execute_statement(
        warehouse_id=warehouse_id,
        statement=data_sql,
        wait_timeout="50s",
    )

    rows: list[list] = []
    column_info: list[ColumnInfoOut] = []

    if result.manifest and result.manifest.schema and result.manifest.schema.columns:
        column_info = [
            ColumnInfoOut(
                name=col.name or "",
                type_text=col.type_text or "UNKNOWN",
                position=idx,
            )
            for idx, col in enumerate(result.manifest.schema.columns)
        ]

    if result.result and result.result.data_array:
        rows = [list(row) for row in result.result.data_array]

    execution_time = (time.time() - start_time) * 1000

    return WidgetDataOut(
        widget_id=body.widget_id,
        columns=column_info,
        rows=rows,
        execution_time_ms=execution_time,
    )


# ============================================================================
# Metric View Builder Endpoints
# ============================================================================


@api.post(
    "/metric-view-builder/generate",
    operation_id="generateMetricViews",
)
def generate_metric_views(
    body: MetricViewJobIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Stream metric view generation progress via SSE."""
    from .metric_view_builder.pipeline import run_pipeline

    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    return StreamingResponse(
        run_pipeline(obo_ws, warehouse_id, body),
        media_type="text/event-stream",
    )


@api.post(
    "/metric-view-builder/deploy",
    response_model=DeployResultOut,
    operation_id="deployMetricView",
)
def deploy_metric_view(
    body: DeployMetricViewIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Deploy a single metric view."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    view_name = body.metric_view_name
    full_name = f"{body.deploy_catalog}.{body.deploy_schema}.{view_name}"

    try:
        # Ensure schema exists
        obo_ws.statement_execution.execute_statement(
            warehouse_id=warehouse_id,
            statement=f"CREATE SCHEMA IF NOT EXISTS `{body.deploy_catalog}`.`{body.deploy_schema}`",
            wait_timeout="30s",
        )
        sql = f"""CREATE OR REPLACE VIEW `{body.deploy_catalog}`.`{body.deploy_schema}`.`{view_name}`
WITH METRICS
LANGUAGE YAML
AS $$
{body.yaml_content}
$$"""
        obo_ws.statement_execution.execute_statement(
            warehouse_id=warehouse_id,
            statement=sql,
            wait_timeout="50s",
        )
        return DeployResultOut(name=view_name, full_name=full_name, success=True)
    except Exception as e:
        return DeployResultOut(name=view_name, full_name=full_name, success=False, error=str(e))


@api.post(
    "/metric-view-builder/deploy-all",
    response_model=list[DeployResultOut],
    operation_id="deployAllMetricViews",
)
def deploy_all_metric_views(
    body: DeployAllMetricViewsIn,
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
    config: ConfigDep,
):
    """Deploy all generated metric views."""
    warehouse_id = get_warehouse_id(obo_ws, config.warehouse_id)
    results = []

    if body.metric_views:
        first = body.metric_views[0]
        try:
            obo_ws.statement_execution.execute_statement(
                warehouse_id=warehouse_id,
                statement=f"CREATE SCHEMA IF NOT EXISTS `{first.deploy_catalog}`.`{first.deploy_schema}`",
                wait_timeout="30s",
            )
        except Exception:
            pass

    for mv in body.metric_views:
        full_name = f"{mv.deploy_catalog}.{mv.deploy_schema}.{mv.metric_view_name}"
        try:
            sql = f"""CREATE OR REPLACE VIEW `{mv.deploy_catalog}`.`{mv.deploy_schema}`.`{mv.metric_view_name}`
WITH METRICS
LANGUAGE YAML
AS $$
{mv.yaml_content}
$$"""
            obo_ws.statement_execution.execute_statement(
                warehouse_id=warehouse_id,
                statement=sql,
                wait_timeout="50s",
            )
            results.append(DeployResultOut(name=mv.metric_view_name, full_name=full_name, success=True))
        except Exception as e:
            results.append(DeployResultOut(name=mv.metric_view_name, full_name=full_name, success=False, error=str(e)))

    return results


@api.get(
    "/metric-view-builder/serving-endpoints",
    response_model=list[ServingEndpointOut],
    operation_id="listServingEndpoints",
)
def list_serving_endpoints(
    obo_ws: Annotated[WorkspaceClient, Depends(get_obo_ws)],
):
    """List available model serving endpoints."""
    endpoints = []
    for ep in obo_ws.serving_endpoints.list():
        if ep.name:
            endpoints.append(ServingEndpointOut(name=ep.name))
    return endpoints
