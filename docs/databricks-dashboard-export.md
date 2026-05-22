# Design: Export Custom Dashboards as Databricks (Lakeview) Dashboards

**Status:** Design note, no code yet.
**Author:** Joseph (via Claude)
**Target release:** TBD

## Problem

The Dashboard Builder stores `WidgetConfig[]` in a Delta table keyed per user. These
dashboards live inside the app and are invisible to the rest of the workspace.

We want a "Publish to Databricks" action that writes the current custom dashboard out
as a native Lakeview (AI/BI) dashboard, so it shows up in the workspace dashboards list
alongside hand-built ones, and can be shared, scheduled, and governed normally.

## What we have today

Each custom dashboard is a `DashboardOut` containing `widgets: WidgetSpec[]`. Each
widget has:

- `type` (`bar_chart`, `line_chart`, `pie_chart`, `table`, `kpi`, `text`)
- `title`, optional `description`
- `data_source` — already enough to produce a SQL statement (same logic lives in
  `execute_widget_query` in `router.py`)
- axis config (`x_axis`, `y_axis`, `color_by`)
- `layout` in `{x, y, w, h}` grid units (12-column grid)

## What Lakeview wants

Lakeview dashboards are `.lvdash.json` documents. Relevant shape (simplified):

```jsonc
{
  "datasets": [
    { "name": "ds_widget_1", "displayName": "...", "queryLines": ["SELECT ..."] }
  ],
  "pages": [
    {
      "name": "page_1",
      "displayName": "Page 1",
      "layout": [
        {
          "widget": {
            "name": "w_widget_1",
            "queries": [{ "name": "main_query", "query": {
              "datasetName": "ds_widget_1",
              "fields": [{ "name": "x", "expression": "l_shipmode" }, ...],
              "disaggregated": false
            }}],
            "spec": {
              "version": 3,
              "widgetType": "bar",
              "encodings": {
                "x": { "fieldName": "x", "scale": { "type": "categorical" } },
                "y": { "fieldName": "y", "scale": { "type": "quantitative" } }
              }
            }
          },
          "position": { "x": 0, "y": 0, "width": 3, "height": 4 }
        }
      ]
    }
  ]
}
```

Key mismatches with our model:

1. **Datasets are first-class.** One `datasetName` reference per widget query. Our
   widgets inline `table_full_name + columns + filters + aggregation`. We'll synthesize
   one dataset per widget (or per unique query) and hand-roll the SQL.
2. **Grid units.** Lakeview uses a 12-column grid too, but height is in row-units
   different from ours. A quick calibration pass will be needed (likely 1:1 on x/w,
   our `h * 2` for height based on typical widget rendering).
3. **Widget types don't map 1:1.**
   - `bar_chart` → `bar` (widgetType `charts-v1` / `bar` encoding)
   - `line_chart` → `line`
   - `pie_chart` → `pie`
   - `table` → `table`
   - `kpi` → `counter` (single scalar — needs different encoding shape)
   - `text` → `markdown`
4. **Encodings.** Lakeview differentiates categorical vs quantitative scales and
   requires explicit type hints. Our widget config doesn't track column types — but
   the backend can resolve them via `table_columns` (UC Tables API) at export time.

## Proposed approach

### API surface

New endpoint:

```
POST /api/dashboard-builder/dashboards/{dashboard_id}/export-to-databricks
  body:  { "parent_path": "/Users/<me>/Dashboards", "warehouse_id": "<id>" }
  returns: { "lakeview_dashboard_id": "...", "url": "..." }
```

- Loads the `DashboardOut` (user or template).
- Builds the `.lvdash.json` using a `LakeviewTranslator`.
- Calls `ws.lakeview.create()` with `parent_path`, `display_name`, and
  `serialized_dashboard=json.dumps(lvdash_doc)`.
- Returns ID and workspace URL.

### Translator module

New file: `src/hobbs/backend/lakeview_export.py`

```python
def build_lvdash(dashboard: DashboardOut, warehouse_id: str, ws: WorkspaceClient) -> dict:
    datasets, widgets = [], []
    for w in dashboard.widgets:
        if w.type == "text":
            widgets.append(_build_text_widget(w))
            continue
        sql = _build_sql(w.data_source)   # same logic as execute_widget_query
        ds_name = f"ds_{w.id}"
        datasets.append({"name": ds_name, "displayName": w.title, "queryLines": [sql]})
        widgets.append(_build_widget(w, ds_name, column_types=_resolve_types(ws, w.data_source)))
    return {
        "datasets": datasets,
        "pages": [{"name": "page_1", "displayName": dashboard.name, "layout": widgets}],
    }
```

Per-type builders (`_build_bar_widget`, `_build_line_widget`, etc.) each return a
`{widget, position}` dict for the page layout.

### Type resolution

We need column types to set `scale.type` correctly. Cheapest: call
`ws.tables.get(full_name=ds.table_full_name).columns`, cache during translation,
match by name. Numeric types (`INT`, `BIGINT`, `DECIMAL`, `DOUBLE`, `FLOAT`) →
quantitative; everything else → categorical.

### SQL synthesis

Extract `_build_sql(data_source)` from `execute_widget_query` into a shared helper.
Both execution and export should produce byte-identical SQL so users don't see a
different dataset in the Lakeview copy.

### "Save back" considerations

Round-tripping (Lakeview → WidgetConfig) is explicitly **out of scope**. Users edit
in the Lakeview UI after export; the app dashboard and the Lakeview dashboard drift.
We should show the original's metadata (exported at, exported dashboard ID) in a
small badge on the dashboard card to signal this.

## Open questions

1. **Parent path UX.** Do we always export to the user's personal dashboards folder,
   or ask them? Default to personal; expose `parent_path` as a button in a popover.
2. **Warehouse attachment.** Lakeview attaches a warehouse to the dashboard so
   queries can run. Reuse the app's warehouse? Let the user pick? Default to app's.
3. **KPI widgets.** Lakeview counters require a `value` field expression; our KPI
   widgets query a single scalar. The translator has to wrap the SQL in a subquery
   that yields a single numeric column.
4. **Aggregation column expressions.** Our frontend allows raw expressions in
   `aggregation_column` (e.g. `l_extendedprice * (1 - l_discount)`). Lakeview
   wants named fields, not expressions, in `encodings.x/y`. Solve by wrapping the
   expression in the generated SQL (`SUM(l_extendedprice * (1 - l_discount)) AS revenue`),
   then encoding against the alias.
5. **Filters vs parameters.** Our widgets have hard-coded filters. Lakeview has
   dashboard-level parameters. Initial export translates filters to `WHERE`
   clauses; parameters are a later enhancement.

## Effort estimate

- SQL synthesis refactor: ~30 min
- Translator module with bar/line/pie/table/kpi/text support: ~3–4 hours
- Column type resolution + caching: ~1 hour
- REST endpoint + frontend button: ~1 hour
- Manual E2E test across all widget types: ~1 hour

Realistic first cut: **half a day** for a working round, another half day polishing
encodings and handling edge cases.

## Minimum working prototype

If we want to validate the approach before committing, the smallest useful scope is:

1. Translator supports `bar_chart` + `text` only.
2. Exports to a fixed `parent_path` (the user's home folder).
3. Returns the new dashboard's URL; no round-trip.

That proves the Lakeview JSON shape is right and the SDK call works; everything else
is additional widget-type coverage.

## References

- [Lakeview REST API — create dashboard](https://docs.databricks.com/api/workspace/lakeview/create)
- [AI/BI dashboard JSON schema](https://docs.databricks.com/en/dashboards/create-ai-bi-dashboards.html)
- Databricks SDK Python: `databricks.sdk.service.dashboards.LakeviewAPI`
