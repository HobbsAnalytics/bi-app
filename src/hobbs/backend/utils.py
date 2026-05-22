from datetime import date, datetime
from decimal import Decimal
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .._metadata import api_prefix, dist_dir
from .logger import logger


# SQL Builder Functions for CRUD operations
def format_sql_value(value: Any) -> str:
    """Convert Python value to SQL literal string."""
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float, Decimal)):
        return str(value)
    if isinstance(value, (date, datetime)):
        return f"'{value}'"
    # String - escape single quotes
    escaped = str(value).replace("'", "''")
    return f"'{escaped}'"


def build_insert_sql(table: str, row: dict[str, Any]) -> str:
    """Build INSERT statement from row data."""
    columns = list(row.keys())
    values = [format_sql_value(row[col]) for col in columns]
    cols_str = ", ".join(columns)
    vals_str = ", ".join(values)
    return f"INSERT INTO {table} ({cols_str}) VALUES ({vals_str})"


def build_update_sql(
    table: str,
    row: dict[str, Any],
    original: dict[str, Any],
    pk_cols: list[str],
) -> str:
    """Build UPDATE statement with WHERE clause from primary keys."""
    # Build SET clause - only include non-PK columns that changed
    set_parts = []
    for col, val in row.items():
        if col in pk_cols:
            continue  # Don't update primary keys
        set_parts.append(f"{col} = {format_sql_value(val)}")

    if not set_parts:
        raise ValueError("No columns to update")

    # Build WHERE clause from original row's primary key values
    where_parts = []
    for pk in pk_cols:
        if pk not in original:
            raise ValueError(f"Primary key '{pk}' not found in original row")
        where_parts.append(f"{pk} = {format_sql_value(original[pk])}")

    set_clause = ", ".join(set_parts)
    where_clause = " AND ".join(where_parts)
    return f"UPDATE {table} SET {set_clause} WHERE {where_clause}"


def build_delete_sql(
    table: str,
    original: dict[str, Any],
    pk_cols: list[str],
) -> str:
    """Build DELETE statement with WHERE clause from primary keys."""
    where_parts = []
    for pk in pk_cols:
        if pk not in original:
            raise ValueError(f"Primary key '{pk}' not found in row")
        where_parts.append(f"{pk} = {format_sql_value(original[pk])}")

    where_clause = " AND ".join(where_parts)
    return f"DELETE FROM {table} WHERE {where_clause}"


def add_not_found_handler(app: FastAPI):
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        logger.debug(
            f"HTTP exception handler called for request {request.url.path} with status code {exc.status_code}"
        )
        if exc.status_code == 404:
            path = request.url.path
            accept = request.headers.get("accept", "")

            is_api = path.startswith(api_prefix)
            is_get_page_nav = request.method == "GET" and "text/html" in accept

            # Heuristic: if the last path segment looks like a file (has a dot), don't SPA-fallback
            looks_like_asset = "." in path.split("/")[-1]

            if (not is_api) and is_get_page_nav and (not looks_like_asset):
                # Let the SPA router handle it
                return FileResponse(dist_dir / "index.html")
        # Default: return the original HTTP error (JSON 404 for API, etc.)
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)

    app.exception_handler(StarletteHTTPException)(http_exception_handler)
