# Custom BI Solutions ✨

> A full-stack Databricks App template built with [`apx`](https://github.com/databricks-solutions/apx).

It ships with a custom dashboard, a Dashboard Builder, Genie chat, a SQL report builder,
a Metric View Builder, a writable "Write Back" page, a Stored Procedure runner, and
starter templates for the Dashboard Builder.

## 🛠️ Tech Stack

- **Backend** Python + [FastAPI](https://fastapi.tiangolo.com/)
- **Frontend** React + [shadcn/ui](https://ui.shadcn.com/)
- **API Client** Auto-generated TypeScript client from OpenAPI schema
- **Platform** Databricks Apps (OBO auth via `user_authorization` scopes)

## 🚀 Where to start

👉 **[HANDOFF.md](./HANDOFF.md)** — the end-to-end runbook for deploying this
app in your own workspace. It lists every `<TODO_*>` / `TEMPLATE_*`
placeholder you need to fill in, the order to do things, the known gotchas
(OBO consent + Terraform PGP), and design-intent notes for the codebase.

### TL;DR for the impatient

```bash
# 0. Fill in placeholders in databricks.yml and app.yml — see HANDOFF.md §3.
# 1. Auth + install deps:
databricks auth login --host <your-workspace-host>
uv sync

# 2. (Optional, for Write Back) Create the writable Delta table:
#    CREATE TABLE IF NOT EXISTS main.default.orders_crud AS
#      SELECT * FROM samples.tpch.orders LIMIT 1000;

# 3. Deploy + run:
uv run apx build
databricks bundle deploy -t dev
databricks bundle run hobbs-app -t dev
```

## 🧑‍💻 Development

```bash
uv run apx dev start      # backend, frontend, OpenAPI watcher
uv run apx dev tail       # live logs
uv run apx dev check      # typecheck + lint
uv run apx dev stop       # stop servers
```

`bun` for frontend deps, `uv` for Python deps (never `npm` or `pip`) — see
`CLAUDE.md` for the full agent-facing rules.

## 🧩 Template Configuration (short version)

Everything marked `TEMPLATE_*` in [`app.yml`](./app.yml) is a placeholder
treated as "unset" by the backend — so the bundled `app.yml` won't crash;
features that aren't configured yet just don't render. Replace placeholders
to enable each feature:

| Env var | Optional? | Purpose |
| --- | --- | --- |
| `HOBBS_WAREHOUSE_ID` | Required | SQL warehouse ID |
| `HOBBS_GENIE_SPACE_ID` | Optional | Enables Genie Chat page |
| `HOBBS_EMBED_DASHBOARD_ID` | Optional | Enables Databricks Dashboard page |
| `HOBBS_CRUD_ORDERS_TABLE` | Required for Write Back | Fully-qualified writable Delta table |
| `HOBBS_DASHBOARD_BUILDER_TABLE` | Required for Dashboard Builder | Auto-created on first save |
| `HOBBS_STORED_PROCS_SCHEMA` | Optional | Enables Stored Procedure page |
| `DATABRICKS_CONFIG_PROFILE` | Dev only | Picks the CLI profile for local runs |

For the full setup walkthrough, gotchas, and design notes, read
**[HANDOFF.md](./HANDOFF.md)**.

---

<p align="center">Built with ❤️ using <a href="https://github.com/databricks-solutions/apx">apx</a></p>
