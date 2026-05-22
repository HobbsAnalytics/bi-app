from importlib import resources
from pathlib import Path
from typing import ClassVar

from dotenv import load_dotenv
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from .._metadata import app_name, app_slug

# project root is the parent of the src folder
project_root = Path(__file__).parent.parent.parent.parent
env_file = project_root / ".env"

if env_file.exists():
    load_dotenv(dotenv_path=env_file)


def _strip_template_placeholder(value: str | None) -> str | None:
    """Normalize `TEMPLATE_*` placeholders (set in app.yml as template defaults) to None."""
    if value is None:
        return None
    if value.startswith("TEMPLATE_") or value == "":
        return None
    return value


class AppConfig(BaseSettings):
    model_config: ClassVar[SettingsConfigDict] = SettingsConfigDict(
        env_file=env_file, env_prefix=f"{app_slug.upper()}_", extra="ignore"
    )
    app_name: str = Field(default=app_name)
    warehouse_id: str | None = Field(default=None, description="SQL Warehouse ID for queries")
    genie_space_id: str | None = Field(default=None, description="Genie space ID for chat")
    embed_dashboard_id: str | None = Field(default=None, description="Dashboard ID for embedding")

    @field_validator("warehouse_id", "genie_space_id", "embed_dashboard_id", "stored_procs_schema", mode="before")
    @classmethod
    def _blank_template_placeholders(cls, v):
        return _strip_template_placeholder(v) if isinstance(v, str) else v
    crud_orders_table: str = Field(
        default="main.default.orders_crud",
        description="Fully qualified table name for orders CRUD"
    )
    dashboard_builder_table: str = Field(
        default="main.default.app_dashboards",
        description="Fully qualified table name for storing custom dashboards"
    )
    metric_view_default_model: str = Field(
        default="databricks-claude-sonnet-4-5",
        description="Default model serving endpoint for metric view generation"
    )
    stored_procs_schema: str | None = Field(
        default=None,
        description=(
            "catalog.schema prefix for the demo stored procedures. "
            "When set, the Stored Procedure page exposes the three built-in procs "
            "(analyze_orders_proc, customer_revenue_proc, supplier_performance_proc) "
            "scoped to this schema. When unset, the page is hidden."
        ),
    )

    @property
    def static_assets_path(self) -> Path:
        return Path(str(resources.files(app_slug))).joinpath("__dist__")
