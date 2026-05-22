"""Built-in starter dashboards shown in the Custom Dashboard Builder.

These are read-only — the frontend opens them in "save a copy" mode so the
user ends up with their own editable dashboard. All queries target the
`samples.tpch.*` dataset that ships with every Databricks workspace.

Template dashboards are identified by IDs prefixed with `TEMPLATE_PREFIX`.
"""

from __future__ import annotations

from datetime import datetime, timezone

from .models import (
    DashboardOut,
    WidgetDataSourceIn,
    WidgetLayoutIn,
    WidgetSpec,
)

TEMPLATE_PREFIX = "template:"
_TEMPLATE_OWNER = "__template__"
_TEMPLATE_TIMESTAMP = datetime(2025, 1, 1, tzinfo=timezone.utc).isoformat()

_LINEITEM = "samples.tpch.lineitem"
_ORDERS = "samples.tpch.orders"
_CUSTOMER = "samples.tpch.customer"


def _widget(**kwargs) -> WidgetSpec:
    """Shorthand for building a WidgetSpec with a layout + data_source in one call."""
    layout = kwargs.pop("layout")
    data_source = kwargs.pop("data_source", None)
    return WidgetSpec(
        layout=WidgetLayoutIn(**layout),
        data_source=WidgetDataSourceIn(**data_source) if data_source else None,
        **kwargs,
    )


def _revenue_overview() -> DashboardOut:
    widgets = [
        _widget(
            id="t1-w1",
            type="kpi",
            title="Total Revenue",
            kpi_column="value",
            kpi_format="$,.0f",
            kpi_label="Total Revenue",
            layout={"x": 0, "y": 0, "w": 3, "h": 2},
            data_source={
                "table_full_name": _LINEITEM,
                "columns": ["SUM(l_extendedprice * (1 - l_discount)) as value"],
                "aggregation": "NONE",
                "order_direction": "ASC",
                "limit": 1,
            },
        ),
        _widget(
            id="t1-w2",
            type="kpi",
            title="Total Orders",
            kpi_column="value",
            kpi_format=",.0f",
            kpi_label="Line Items",
            layout={"x": 3, "y": 0, "w": 3, "h": 2},
            data_source={
                "table_full_name": _LINEITEM,
                "columns": ["COUNT(*) as value"],
                "aggregation": "NONE",
                "order_direction": "ASC",
                "limit": 1,
            },
        ),
        _widget(
            id="t1-w3",
            type="kpi",
            title="Avg Discount",
            kpi_column="value",
            kpi_format=".2%",
            kpi_label="Average Discount",
            layout={"x": 6, "y": 0, "w": 3, "h": 2},
            data_source={
                "table_full_name": _LINEITEM,
                "columns": ["AVG(l_discount) as value"],
                "aggregation": "NONE",
                "order_direction": "ASC",
                "limit": 1,
            },
        ),
        _widget(
            id="t1-w4",
            type="bar_chart",
            title="Revenue by Ship Mode",
            x_axis="l_shipmode",
            y_axis="value",
            layout={"x": 0, "y": 2, "w": 6, "h": 4},
            data_source={
                "table_full_name": _LINEITEM,
                "columns": ["l_shipmode", "value"],
                "group_by": "l_shipmode",
                "aggregation": "SUM",
                "aggregation_column": "l_extendedprice * (1 - l_discount)",
                "order_by": "value",
                "order_direction": "DESC",
                "limit": 10,
            },
        ),
        _widget(
            id="t1-w5",
            type="pie_chart",
            title="Revenue by Line Status",
            x_axis="l_linestatus",
            y_axis="value",
            layout={"x": 6, "y": 2, "w": 6, "h": 4},
            data_source={
                "table_full_name": _LINEITEM,
                "columns": ["l_linestatus", "value"],
                "group_by": "l_linestatus",
                "aggregation": "SUM",
                "aggregation_column": "l_extendedprice * (1 - l_discount)",
                "order_direction": "ASC",
                "limit": 10,
            },
        ),
    ]
    return _build(
        id_="revenue-overview",
        name="TPC-H Revenue Overview",
        description="KPIs + revenue breakdowns from samples.tpch.lineitem. A starting point for pricing and shipping analysis.",
        widgets=widgets,
    )


def _orders_over_time() -> DashboardOut:
    widgets = [
        _widget(
            id="t2-w1",
            type="text",
            title="About this dashboard",
            text_content=(
                "## Orders Over Time\n\n"
                "Built from `samples.tpch.orders` and `samples.tpch.lineitem`. "
                "Open **Save a copy** to make it yours, then swap the tables "
                "for your own data."
            ),
            layout={"x": 0, "y": 0, "w": 12, "h": 2},
        ),
        _widget(
            id="t2-w2",
            type="line_chart",
            title="Monthly Order Volume",
            x_axis="month",
            y_axis="value",
            layout={"x": 0, "y": 2, "w": 12, "h": 4},
            data_source={
                "table_full_name": _ORDERS,
                "columns": ["DATE_TRUNC('month', o_orderdate) as month", "value"],
                "group_by": "DATE_TRUNC('month', o_orderdate)",
                "aggregation": "COUNT",
                "aggregation_column": "*",
                "order_by": "month",
                "order_direction": "ASC",
                "limit": 100,
            },
        ),
        _widget(
            id="t2-w3",
            type="bar_chart",
            title="Orders by Priority",
            x_axis="o_orderpriority",
            y_axis="value",
            layout={"x": 0, "y": 6, "w": 6, "h": 4},
            data_source={
                "table_full_name": _ORDERS,
                "columns": ["o_orderpriority", "value"],
                "group_by": "o_orderpriority",
                "aggregation": "COUNT",
                "aggregation_column": "*",
                "order_by": "o_orderpriority",
                "order_direction": "ASC",
                "limit": 10,
            },
        ),
        _widget(
            id="t2-w4",
            type="pie_chart",
            title="Orders by Status",
            x_axis="o_orderstatus",
            y_axis="value",
            layout={"x": 6, "y": 6, "w": 6, "h": 4},
            data_source={
                "table_full_name": _ORDERS,
                "columns": ["o_orderstatus", "value"],
                "group_by": "o_orderstatus",
                "aggregation": "COUNT",
                "aggregation_column": "*",
                "order_direction": "ASC",
                "limit": 10,
            },
        ),
    ]
    return _build(
        id_="orders-over-time",
        name="TPC-H Orders Over Time",
        description="Monthly volume, priority, and status breakdowns of samples.tpch.orders.",
        widgets=widgets,
    )


def _customer_segmentation() -> DashboardOut:
    widgets = [
        _widget(
            id="t3-w1",
            type="kpi",
            title="Total Customers",
            kpi_column="value",
            kpi_format=",.0f",
            kpi_label="Total Customers",
            layout={"x": 0, "y": 0, "w": 3, "h": 2},
            data_source={
                "table_full_name": _CUSTOMER,
                "columns": ["COUNT(*) as value"],
                "aggregation": "NONE",
                "order_direction": "ASC",
                "limit": 1,
            },
        ),
        _widget(
            id="t3-w2",
            type="kpi",
            title="Avg Account Balance",
            kpi_column="value",
            kpi_format="$,.2f",
            kpi_label="Avg Balance",
            layout={"x": 3, "y": 0, "w": 3, "h": 2},
            data_source={
                "table_full_name": _CUSTOMER,
                "columns": ["AVG(c_acctbal) as value"],
                "aggregation": "NONE",
                "order_direction": "ASC",
                "limit": 1,
            },
        ),
        _widget(
            id="t3-w3",
            type="bar_chart",
            title="Customers by Market Segment",
            x_axis="c_mktsegment",
            y_axis="value",
            layout={"x": 0, "y": 2, "w": 6, "h": 4},
            data_source={
                "table_full_name": _CUSTOMER,
                "columns": ["c_mktsegment", "value"],
                "group_by": "c_mktsegment",
                "aggregation": "COUNT",
                "aggregation_column": "*",
                "order_by": "value",
                "order_direction": "DESC",
                "limit": 10,
            },
        ),
        _widget(
            id="t3-w4",
            type="bar_chart",
            title="Avg Balance by Segment",
            x_axis="c_mktsegment",
            y_axis="value",
            layout={"x": 6, "y": 2, "w": 6, "h": 4},
            data_source={
                "table_full_name": _CUSTOMER,
                "columns": ["c_mktsegment", "value"],
                "group_by": "c_mktsegment",
                "aggregation": "AVG",
                "aggregation_column": "c_acctbal",
                "order_by": "value",
                "order_direction": "DESC",
                "limit": 10,
            },
        ),
        _widget(
            id="t3-w5",
            type="table",
            title="Top 10 Customers by Balance",
            layout={"x": 0, "y": 6, "w": 12, "h": 5},
            data_source={
                "table_full_name": _CUSTOMER,
                "columns": ["c_name", "c_mktsegment", "c_nationkey", "c_acctbal"],
                "aggregation": "NONE",
                "order_by": "c_acctbal",
                "order_direction": "DESC",
                "limit": 10,
            },
        ),
    ]
    return _build(
        id_="customer-segmentation",
        name="TPC-H Customer Segmentation",
        description="Market segment composition and top-balance customers from samples.tpch.customer.",
        widgets=widgets,
    )


def _build(*, id_: str, name: str, description: str, widgets: list[WidgetSpec]) -> DashboardOut:
    return DashboardOut(
        id=f"{TEMPLATE_PREFIX}{id_}",
        name=name,
        description=description,
        widgets=widgets,
        owner_id=_TEMPLATE_OWNER,
        created_at=_TEMPLATE_TIMESTAMP,
        updated_at=_TEMPLATE_TIMESTAMP,
    )


def list_templates() -> list[DashboardOut]:
    return [_revenue_overview(), _orders_over_time(), _customer_segmentation()]


def get_template(dashboard_id: str) -> DashboardOut | None:
    for t in list_templates():
        if t.id == dashboard_id:
            return t
    return None


def is_template_id(dashboard_id: str) -> bool:
    return dashboard_id.startswith(TEMPLATE_PREFIX)
