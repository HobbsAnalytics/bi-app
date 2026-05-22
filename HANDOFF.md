# Custom BI Solutions — Handoff Guide

This is the **single source of truth** for standing this app up in a new
Databricks workspace. Written so a human engineer **or an AI coding agent**
(e.g. Claude Code) can follow it end to end. If anything in this file
disagrees with `README.md`, prefer this file.

The app is a full-stack Databricks App template built with
[`apx`](https://github.com/databricks-solutions/apx) — FastAPI backend +
React/shadcn frontend, OAuth on-behalf-of (OBO) auth, an auto-generated
TypeScript API client from the FastAPI OpenAPI schema.

---

## 1. What this app gives you

| Page | What it shows | Backing primitives |
|---|---|---|
| **Custom Dashboard** | Pre-built KPI/chart dashboard over `samples.tpch.lineitem` | SQL warehouse via OBO |
| **Custom Dashboard Builder** | User builds their own dashboards (bar/line/pie/table/KPI/text widgets) and saves them per user | Delta table `HOBBS_DASHBOARD_BUILDER_TABLE` |
| **SQL Report Builder** | Catalog → schema → table picker, column selection, filters, run, page through results | `SHOW CATALOGS/SCHEMAS/TABLES` via warehouse |
| **Metric View Builder** | Pick a table, LLM generates draft Metric View YAML (1.1), edit, deploy to UC | Foundation Model endpoint (default `databricks-claude-sonnet-4-5`) + UC `CREATE OR REPLACE VIEW WITH METRICS` |
| **Write Back** | Editable grid (insert/update/delete) over a Delta table | Delta table `HOBBS_CRUD_ORDERS_TABLE` + statement_execution |
| **Genie Chat** | Conversational SQL chat against a Genie space | Genie space `HOBBS_GENIE_SPACE_ID` |
| **Databricks Dashboard** | Embeds an existing AI/BI dashboard | Dashboard `HOBBS_EMBED_DASHBOARD_ID` |
| **Stored Procedure** | Runs 3 demo TPC-H procs with parameter UI | `HOBBS_STORED_PROCS_SCHEMA.{analyze_orders_proc, customer_revenue_proc, supplier_performance_proc}` |
| **Self Service Analytics** | In-app instructions page (also serves as template setup checklist) | None |

Every page that depends on optional config (Genie, embed, stored procs) is
**automatically hidden** when its env var is left as `TEMPLATE_*` — the
backend's `_strip_template_placeholder` treats `TEMPLATE_*` as unset.

### Stack

- **Backend** Python 3.11+, FastAPI, pydantic-settings, databricks-sdk
- **Frontend** React + Vite + shadcn/ui + TanStack Router/Query
- **Build/dev** [`apx`](https://github.com/databricks-solutions/apx) (managed via `uv`)
- **Frontend package manager** **`bun`** (never `npm`)
- **Python package manager** **`uv`** (never `pip`)
- **Auth** OBO OAuth via Databricks Apps runtime — the app SP never makes SQL calls; every request flows under the requesting user

---

## 2. Prerequisites

You need:

- A Databricks workspace with **Databricks Apps enabled**.
- Permission to deploy apps + attach a SQL warehouse to them.
- The **Databricks CLI v0.225+** (`databricks --version`).
- **Python 3.11+** and **`uv`** (`pip install uv` or `brew install uv`).
- **Node.js 20+** and **`bun`** (`npm i -g bun` or `brew install bun`).
- A **SQL warehouse** the app's users can `CAN_USE`. Serverless is recommended for fast cold-starts; classic works fine.
- (Optional) A Genie space, an AI/BI dashboard, a schema you can `CREATE TABLE` in, and a foundation-model endpoint (default `databricks-claude-sonnet-4-5` is available in all workspaces with Foundation Model API enabled).

---

## 3. Values you must fill in for your environment

Two checked-in config files use placeholders; the backend treats anything
starting with `TEMPLATE_` as "unset" so leaving optional placeholders in is
safe — the app still starts.

| Placeholder | Required? | Where to find it | Files |
|---|---|---|---|
| `<TODO_WAREHOUSE_ID>` | **Yes** | Workspace → SQL Warehouses → click your warehouse → ID is in the URL | `databricks.yml`, `app.yml` (`HOBBS_WAREHOUSE_ID`) |
| `<TODO_OWNER_EMAIL>` | **Yes** | The Databricks user who will own/manage the app | `databricks.yml` |
| `<TODO_WORKSPACE_HOST>` | **Yes** for `demo_generator` / `bi-app` / `biappv2` targets | Your workspace URL (no trailing slash, e.g. `https://<acct>.cloud.databricks.com`) | `databricks.yml` |
| `TEMPLATE_GENIE_SPACE_ID` | Optional | Genie space URL: `.../genie/rooms/<ID>` | `app.yml` |
| `TEMPLATE_EMBED_DASHBOARD_ID` | Optional | Any AI/BI dashboard URL: `.../dashboardsv3/<ID>` | `app.yml` |
| `TEMPLATE_STORED_PROCS_SCHEMA` | Optional | `catalog.schema` you own (where you'll create the 3 demo procs) | `app.yml` |
| `HOBBS_CRUD_ORDERS_TABLE` | **Required to use Write Back** | Defaults to `main.default.orders_crud` — change if you want a different home | `app.yml` |
| `HOBBS_DASHBOARD_BUILDER_TABLE` | **Required to use Custom Dashboard Builder** | Defaults to `main.default.app_dashboards` — change if you want a different home | `app.yml` |

Find every placeholder in one go:

```bash
grep -rn -E '<TODO_|TEMPLATE_(WAREHOUSE|GENIE|EMBED|STORED)' \
  --include='*.yml' --include='*.yaml' --include='*.md' .
```

---

## 4. End-to-end setup (a runbook)

### 4.0 — Authenticate and install deps

```bash
# From the project root.
databricks auth login --host <TODO_WORKSPACE_HOST>   # creates a CLI profile
uv sync                                              # installs Python deps + apx
```

The frontend deps are installed automatically by `apx build` / `apx dev`.
If you want to install ahead of time: `cd src/hobbs/ui && bun install`.

### 4.1 — Edit the placeholders

Open `databricks.yml` and `app.yml`, replace every `<TODO_*>` with values
for your workspace. At minimum:

- `<TODO_WAREHOUSE_ID>` (in both files)
- `<TODO_OWNER_EMAIL>` (in `databricks.yml`)
- `<TODO_WORKSPACE_HOST>` in any of the secondary targets you intend to use
  (or delete those targets if you only need the default `dev` target — the
  `dev` target uses your active CLI profile's workspace automatically).

Leave the four `TEMPLATE_*` env vars in `app.yml` as-is for a first deploy —
the corresponding pages will be hidden until you fill them in.

### 4.2 — Create the writable tables

The Write Back and Dashboard Builder pages each need a Delta table. The
Dashboard Builder table is auto-created on first save, but the **Write Back
table you must create yourself** — pick a schema you own and have
`CREATE TABLE` on:

```sql
-- "Write Back" — seed from the TPC-H sample.
CREATE TABLE IF NOT EXISTS main.default.orders_crud AS
SELECT * FROM samples.tpch.orders LIMIT 1000;
```

If you used a different schema, update `HOBBS_CRUD_ORDERS_TABLE` (and
`HOBBS_DASHBOARD_BUILDER_TABLE`) in `app.yml` to match.

> The exact same SQL is also displayed in-app on the "Self Service
> Analytics" page under "Template Setup" — useful once the app is running.

### 4.3 — First deploy

```bash
databricks bundle deploy -t dev
```

If you hit
```
error downloading Terraform: unable to verify checksums signature: openpgp: key expired
```
use the local-terraform workaround (see §6 "Terraform PGP gotcha").

When the deploy finishes, run the app:

```bash
databricks bundle run hobbs-app -t dev
```

Open the URL it prints, sign in, and click through the OBO consent prompt.

### 4.4 — Verify

Pages that should work immediately on a fresh deploy (no optional config
needed):

- **Custom Dashboard** — queries `samples.tpch.lineitem` (exists in every workspace)
- **SQL Report Builder** — uses your warehouse's `SHOW CATALOGS` etc.
- **Metric View Builder** — needs `serving.serving-endpoints` scope (it's in the default scope list)
- **Custom Dashboard Builder** — auto-creates `HOBBS_DASHBOARD_BUILDER_TABLE` on first save

Pages that will appear once their `TEMPLATE_*` is replaced:

- **Genie Chat** — set `HOBBS_GENIE_SPACE_ID`
- **Databricks Dashboard** — set `HOBBS_EMBED_DASHBOARD_ID`
- **Stored Procedure** — set `HOBBS_STORED_PROCS_SCHEMA` (after creating the 3 procs)
- **Write Back** — needs `HOBBS_CRUD_ORDERS_TABLE` to point at an existing writable Delta table (see §4.2)

After editing `app.yml`, redeploy:

```bash
uv run apx build
databricks bundle deploy -t dev
databricks bundle run hobbs-app -t dev
```

### 4.5 — (Optional) Wire up Genie

1. Workspace → **SQL** → **Genie** → **New space**.
2. Attach your warehouse, add a few tables, save.
3. Copy the ID from the URL (`/genie/rooms/<ID>`).
4. Replace `TEMPLATE_GENIE_SPACE_ID` in `app.yml`.
5. Redeploy.

### 4.6 — (Optional) Embed a Databricks dashboard

1. Open any AI/BI dashboard, copy the ID from the URL (`/dashboardsv3/<ID>`).
2. Replace `TEMPLATE_EMBED_DASHBOARD_ID` in `app.yml`.
3. Redeploy.

### 4.7 — (Optional) Stored Procedures

1. Pick a schema you own (e.g. `main.default`).
2. Run the `CREATE PROCEDURE` SQL from the in-app **Self Service
   Analytics → Template Setup → 5. Stored Procedures** card (covers
   `analyze_orders_proc`; create `customer_revenue_proc` and
   `supplier_performance_proc` with the parameters listed in
   `src/hobbs/backend/router.py::_get_stored_procs`).
3. Set `HOBBS_STORED_PROCS_SCHEMA` in `app.yml` to that `catalog.schema`.
4. Redeploy.

---

## 5. Local development

```bash
# Start backend + frontend + OpenAPI watcher in one command.
uv run apx dev start

# Check status (running ports, etc.)
uv run apx dev status

# View live logs
uv run apx dev tail

# Stop everything
uv run apx dev stop

# Typecheck + lint (run this after every code change)
uv run apx dev check
```

Local config comes from a gitignored `.env` (same `HOBBS_*` keys as
`app.yml`). For SDK calls to work, set `DATABRICKS_CONFIG_PROFILE` to your
CLI profile name.

Frontend dev gotchas:

- Use **`bun`**, never `npm`.
- Add components via `bunx shadcn@latest add <name> --yes` (the `--yes`
  matters), then move them under `src/hobbs/ui/components/` grouped by
  feature.
- Data fetching: always `useXSuspense` hooks paired with `Suspense` and
  `Skeleton`.
- After backend changes, the OpenAPI watcher regenerates the TS client
  automatically (don't run `apx openapi` while `dev start` is active).

---

## 6. Known gotchas (read before redeploying)

### OBO consent breaks with the full scope list

The base `user_api_scopes` in `databricks.yml` declares 6 scopes:
`sql`, `dashboards.genie`, `catalog.catalogs`, `catalog.schemas`,
`catalog.tables`, `serving.serving-endpoints`.

In some workspaces, **fresh deploys with the full list break the OBO
consent handshake** — the app renders "Something went wrong" with no
backend traffic. One of the `catalog.*` scopes is the culprit (the
`bi-app` deployment works only because it predates that scope being
added).

**Confirmed-working scope set for fresh deploys:**
```yaml
user_api_scopes:
  - sql
  - dashboards.genie
  - serving.serving-endpoints
```

**Catalog/schema dropdowns still work** with this reduced set — they use
SQL `SHOW CATALOGS` / `SHOW SCHEMAS` via the warehouse, not the
unity-catalog APIs. The `serving.serving-endpoints` scope is needed for
the Metric View Builder's model dropdown.

If you need to deploy fresh, use the `biappv2` target (which has the
3-scope override) — but **DAB merges list fields rather than replacing
them**, so the deploy will still append the broken `catalog.*` scopes
back on. Patch via the API after each deploy:

```bash
TOKEN=$(databricks auth token -p <profile> | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
curl -X PATCH -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"user_api_scopes":["sql","dashboards.genie","serving.serving-endpoints"]}' \
  "<TODO_WORKSPACE_HOST>/api/2.0/apps/<app-name>?update_mask=user_api_scopes"
```

Then re-run the app. (See the comment in the `biappv2` target for context.)

### Terraform PGP key expiration on `bundle deploy`

`databricks bundle deploy` may fail with:
```
error downloading Terraform: unable to verify checksums signature: openpgp: key expired
```

Workaround: point the CLI at a local terraform and declare its version:

```bash
DATABRICKS_TF_EXEC_PATH=$(which terraform) \
DATABRICKS_TF_VERSION=$(terraform version -json | python3 -c 'import sys,json;print(json.load(sys.stdin)["terraform_version"])') \
databricks bundle deploy -t <target>
```

Use the same env vars for `databricks bundle run`.

### Fresh consent prompt

After changing `user_api_scopes`, redeploy **and** open the app in an
incognito window (or revoke via User Settings → Applications) to trigger a
fresh consent prompt.

---

## 7. Repo layout

```
.
├── HANDOFF.md             ← you are here
├── README.md              ← shorter overview; defers to HANDOFF.md
├── CLAUDE.md              ← agent-facing rules (bun, uv, suspense, etc.)
├── app.yml                ← Databricks Apps runtime config (env + command)
├── databricks.yml         ← Bundle config: app resource, OBO scopes, targets
├── pyproject.toml         ← Python deps + apx metadata
├── package.json           ← Frontend deps (managed via bun)
├── tsconfig.json          ← Frontend TS config (extends apx defaults)
├── docs/                  ← Design notes (e.g. lakeview-dashboard export)
└── src/hobbs/
    ├── _metadata.py       ← Auto-generated by apx
    ├── _version.py        ← Auto-generated by apx
    ├── backend/           ← FastAPI app
    │   ├── app.py             ← Entry point — mounts /api and serves frontend
    │   ├── config.py          ← AppConfig (pydantic-settings) — env-driven
    │   ├── dependencies.py    ← OBO WorkspaceClient + config injection
    │   ├── dashboard_templates.py  ← Built-in Dashboard Builder templates
    │   ├── logger.py
    │   ├── models.py          ← Pydantic 3-model pattern (Entity / In / Out)
    │   ├── router.py          ← All /api routes (single file)
    │   ├── runtime.py
    │   ├── utils.py           ← SQL building helpers
    │   └── metric_view_builder/  ← LLM-driven Metric View generation pipeline
    │       ├── models.py
    │       ├── pipeline.py    ← SSE-streamed multi-step pipeline
    │       ├── prompts.py
    │       └── yaml_fixes.py
    └── ui/                ← React frontend (Vite + TanStack)
        ├── main.tsx
        ├── routes/        ← TanStack Router file-based routes
        ├── components/    ← Grouped by feature (chat/, crud/, charts/,
        │                     dashboard-builder/, report-builder/,
        │                     metric-view-builder/, ui/, apx/)
        ├── hooks/
        ├── lib/           ← api.ts (auto-generated client), utils, selector
        └── types/
```

---

## 8. How the app is wired (design notes)

A few things that aren't obvious from a cold read:

- **OBO everywhere.** Every backend endpoint takes a `Depends(get_obo_ws)`
  WorkspaceClient and acts on behalf of the requesting user. The app SP
  itself never makes SQL or Genie calls — perms are checked against the
  user, not the SP. See `src/hobbs/backend/dependencies.py`.

- **Catalog/schema discovery via SQL, not UC APIs.** The Report Builder
  uses `SHOW CATALOGS` / `SHOW SCHEMAS` / `SHOW TABLES` against the
  warehouse — so it works even without the `catalog.*` OBO scopes. This
  is why we can safely drop those scopes in §6 above.

- **Template placeholders are opt-in defaults.** `config.py` defines a
  `_strip_template_placeholder` helper applied to every optional field via
  a pydantic `field_validator`. Any value starting with `TEMPLATE_`
  becomes `None`, and the corresponding pages render an empty state
  instead of crashing.

- **Auto-generated API client.** Adding a new endpoint requires
  `response_model=` and `operation_id=` so the OpenAPI watcher regenerates
  the TS client cleanly. Frontend imports the typed client from
  `src/hobbs/ui/lib/api.ts`.

- **Dashboard Builder is per-user.** Saved dashboards are filtered by
  `owner_id = current_user.id`. Built-in templates (`template:*` IDs)
  appear at the top of every user's list and are read-only.

- **Metric View Builder pipeline is SSE-streamed.** `pipeline.run_pipeline`
  yields events for each phase (sampling, prompting, parsing, fixing); the
  frontend uses `use-metric-view-sse.ts` to render progress.

- **Warehouse fallback.** If `HOBBS_WAREHOUSE_ID` is unset, the backend
  auto-discovers a warehouse — but it may pick a stopped or wrong one.
  Always pin a specific warehouse for production.

---

## 9. Hand-off checklist

Before you call this "done":

- [ ] `databricks bundle deploy -t dev` succeeds.
- [ ] `databricks bundle run hobbs-app -t dev` returns a URL; the app loads.
- [ ] Custom Dashboard page renders revenue/orders/discount charts.
- [ ] SQL Report Builder lists catalogs → schemas → tables and runs a query.
- [ ] Metric View Builder lists serving endpoints and generates a draft MV.
- [ ] Custom Dashboard Builder lists the built-in templates.
- [ ] (Optional) After filling in placeholders + redeploying, the
      Genie Chat / Embed Dashboard / Stored Procedure / Write Back pages all work.

---

## 10. Out of scope

- Multi-tenant isolation beyond per-user `owner_id` filtering.
- A native UI for editing the OBO consent scopes.
- Publishing custom dashboards as Lakeview dashboards (see
  `docs/databricks-dashboard-export.md` for the design note).
- Authentication other than Databricks Apps' built-in OBO.
