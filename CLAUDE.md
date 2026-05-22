# Do's and Don'ts
- If the apx development servers are started, don't regenerate the OpenAPI client.
- Prefer running apx related commands via mcp server if it's available.
- Prefer to add new components via shadcn mcp server if it's available.
- When using the API calls on the frontend, use error boundaries to handle errors.
- Run apx dev check command (via CLI) to check for errors in the project code after making changes.
- If agent has access to native browser tool, use it to verify changes on the frontend. If such tool is not present or is not working, use playwright mcp to automate browser actions (e.g. screenshots, clicks, etc.).
- **Databricks SDK:** Use the apx MCP tools (`search_databricks_sdk`, `get_method_spec`, `get_model_spec`) to look up Databricks SDK methods and models instead of guessing or hallucinating API signatures.

## Package Management
- **Frontend:** Always use `bun` (never `npm`)
- **Python:** Always use `uv` (never `pip`)

## Component Management
- **Adding components:** When adding a new component via CLI command, always add `--yes` flag to skip confirmation
- **Component location:** If component was added to a wrong location (e.g. stored into `src/components` instead of `src/hobbs/ui/components`), move it to the proper folder
- **Component organization:** Prefer grouping components by functionality rather than by file type (e.g. `src/hobbs/ui/components/chat/`)

## Project Structure
Full-stack app: `src/hobbs/ui/` (React + Vite) and `src/hobbs/backend/` (FastAPI). Backend serves frontend at `/` and API at `/api`. API client auto-generated from OpenAPI schema.

## Models & API
- **3-model pattern:** `Entity` (DB), `EntityIn` (input), `EntityOut` (output)
- **API routes must have:** `response_model` and `operation_id` for client generation

## Frontend Rules
- **Routing:** `@tanstack/react-router` (routes in `src/hobbs/ui/routes/`)
- **Data fetching:** Always use `useXSuspense` hooks with `Suspense` and `Skeleton` components
- **Pattern:** Render static elements immediately, fetch API data with suspense
- **Components:** Use shadcn/ui, add to `src/hobbs/ui/components/`
- **Data access:** Use `selector()` function for clean destructuring (e.g., `const {data: profile} = useProfileSuspense(selector())`)

## Development Commands

**Start dev servers** (backend, frontend, OpenAPI watcher):
```bash
uv run apx dev start
```

**Check status** (shows running servers and ports):
```bash
uv run apx dev status
```

**View logs** (stored in `~/.apx/{app_id}/logs/`):
```bash
uv run apx dev logs              # All logs
uv run apx dev logs --ui         # Frontend only
uv run apx dev logs --backend    # Backend only
uv run apx dev tail              # Live stream
```

**Stop servers:**
```bash
uv run apx dev stop
```

**Build for production:**
```bash
uv run apx build
```

**OpenAPI generation** (auto-runs with `dev start`):
```bash
uv run apx openapi               # Generate once
uv run apx openapi --watch       # Watch mode
```

**Note:** The OpenAPI watcher runs automatically with `dev start`. Manual generation is rarely needed.

## Deployment Notes

### Terraform PGP key expiration (bundle deploy)
`databricks bundle deploy` may fail with `error downloading Terraform: unable to verify checksums signature: openpgp: key expired`. Workaround: point the CLI at a local terraform and declare the version explicitly.
```bash
DATABRICKS_TF_EXEC_PATH=$(which terraform) \
DATABRICKS_TF_VERSION=$(terraform version -json | python3 -c 'import sys,json;print(json.load(sys.stdin)["terraform_version"])') \
databricks bundle deploy -t <target> -p <profile>
```
Use the same env vars for `databricks bundle run`.

### OBO scopes break consent on fresh deploys
The base `user_api_scopes` list under `resources.apps.hobbs-app` in `databricks.yml` declares 6 scopes (`sql`, `dashboards.genie`, `catalog.catalogs`, `catalog.schemas`, `catalog.tables`, `serving.serving-endpoints`). Apps deployed with the **full** list render "Something went wrong" on first load with no backend traffic — one of the **`catalog.*`** scopes fails during the OBO consent handshake. Bisected on `biappv2`: `serving.serving-endpoints` is fine; the `catalog.catalogs` / `catalog.schemas` / `catalog.tables` group is the culprit (one of them, not yet narrowed further).

The catalog/schema dropdowns in the app intentionally use SQL `SHOW CATALOGS` / `SHOW SCHEMAS` against the warehouse so they need only the `sql` scope, not unity-catalog scopes — so dropping the catalog.* scopes does not break those dropdowns. The serving-endpoints scope, however, is required for the Metric View Builder's Model dropdown.

The existing `bi-app` works only because it was deployed before the catalog.* scopes were added and has not been redeployed since.

**Confirmed-working scope set** for fresh deploys:
```yaml
user_api_scopes:
  - sql
  - dashboards.genie
  - serving.serving-endpoints
```

**Deployment steps for a new app target:**
1. Add a target in `databricks.yml` with the 3-scope override (see the `biappv2` target for an example).
2. Deploy: `databricks bundle deploy -t <target> -p <profile>`
3. **Patch the scopes via the REST API** (DAB merges list fields rather than replacing, so the bundle deploy will have appended the broken `catalog.*` scopes back on):
   ```bash
   TOKEN=$(databricks auth token -p <profile> | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
   curl -X PATCH -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"user_api_scopes":["sql","dashboards.genie","serving.serving-endpoints"]}' \
     "https://<workspace-host>/api/2.0/apps/<app-name>?update_mask=user_api_scopes"
   ```
4. Run the app: `databricks bundle run hobbs-app -t <target> -p <profile>`
5. Re-patch after every `bundle deploy` until the base `user_api_scopes` list in the resource is fixed.

**Do not redeploy `bi-app` without first reducing the base `user_api_scopes` list** — it will inherit the full 6-scope list and break the same way `biappv2` originally did.