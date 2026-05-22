import { useQuery, useSuspenseQuery, useMutation } from "@tanstack/react-query";
import type { UseQueryOptions, UseSuspenseQueryOptions, UseMutationOptions } from "@tanstack/react-query";

export interface AppConfigOut {
  crud_orders_table: string;
  dashboard_builder_table: string;
  embed_dashboard_id: string | null;
  genie_space_id: string | null;
  metric_view_default_model: string;
  stored_procedures: Record<string, string>[];
  warehouse_id: string | null;
}

export interface ApplyChangesIn {
  changes: CrudChangeIn[];
}

export interface ApplyChangesOut {
  deleted: number;
  errors: string[];
  inserted: number;
  success: boolean;
  updated: number;
}

export interface CatalogOut {
  name: string;
}

export interface ColumnInfoOut {
  name: string;
  position: number;
  type_text: string;
}

export interface ComplexValue {
  display?: string | null;
  primary?: boolean | null;
  ref?: string | null;
  type?: string | null;
  value?: string | null;
}

export interface CrudChangeIn {
  original?: Record<string, unknown> | null;
  row: Record<string, unknown>;
  type: "insert" | "update" | "delete";
}

export interface CrudColumnOut {
  is_primary_key: boolean;
  name: string;
  type: string;
}

export interface CrudRowsOut {
  columns: CrudColumnOut[];
  page: number;
  page_size: number;
  rows: Record<string, unknown>[];
  total_count: number;
}

export interface DashboardIn {
  description?: string | null;
  name: string;
  widgets: WidgetSpec[];
}

export interface DashboardListItemOut {
  created_at: string;
  description?: string | null;
  id: string;
  is_template?: boolean;
  name: string;
  owner_id: string;
  updated_at: string;
  widget_count: number;
}

export interface DashboardOut {
  created_at: string;
  description?: string | null;
  id: string;
  is_template?: boolean;
  name: string;
  owner_id: string;
  updated_at: string;
  widgets: WidgetSpec[];
}

export interface DashboardSummary {
  avg_discount: number;
  total_orders: number;
  total_revenue: number;
}

export interface DeployAllMetricViewsIn {
  metric_views: DeployMetricViewIn[];
}

export interface DeployMetricViewIn {
  deploy_catalog: string;
  deploy_schema: string;
  metric_view_name: string;
  yaml_content: string;
}

export interface DeployResultOut {
  error?: string | null;
  full_name: string;
  name: string;
  success: boolean;
}

export interface DiscountByReturnFlagItem {
  avg_discount: number;
  avg_tax: number;
  item_count: number;
  return_flag: string;
}

export interface DiscountByReturnFlagOut {
  data: DiscountByReturnFlagItem[];
}

export interface EmbedDashboardOut {
  dashboard_id: string;
  embed_url: string;
}

export interface ExecuteWidgetIn {
  data_source: WidgetDataSourceIn;
  widget_id: string;
}

export interface GenieAttachmentOut {
  attachment_id?: string | null;
  query_description?: string | null;
  query_sql?: string | null;
  text_content?: string | null;
}

export interface GenieCreateMessageIn {
  content: string;
  conversation_id: string;
}

export interface GenieFeedbackIn {
  conversation_id: string;
  message_id: string;
  rating: "POSITIVE" | "NEGATIVE";
}

export interface GenieMessageOut {
  attachments?: GenieAttachmentOut[];
  content: string;
  conversation_id: string;
  created_timestamp?: number | null;
  error?: string | null;
  message_id: string;
  status?: string | null;
}

export interface GenieQueryResultOut {
  columns: string[];
  rows: unknown[][];
}

export interface GenieStartConversationIn {
  content: string;
}

export interface HTTPValidationError {
  detail?: ValidationError[];
}

export interface MetricViewJobIn {
  deploy_catalog?: string;
  deploy_schema?: string;
  model_serving_endpoint?: string;
  schema_filter?: string[] | null;
  source_catalog?: string;
}

export interface Name {
  family_name?: string | null;
  given_name?: string | null;
}

export interface OrdersOverTimeItem {
  ship_date: string;
  total_orders: number;
  total_revenue: number;
}

export interface OrdersOverTimeOut {
  data: OrdersOverTimeItem[];
}

export interface QuantityByShipInstructItem {
  avg_price: number;
  order_count: number;
  ship_instruct: string;
  total_quantity: number;
}

export interface QuantityByShipInstructOut {
  data: QuantityByShipInstructItem[];
}

export interface ReportFilterIn {
  column: string;
  operator: "=" | "!=" | ">" | "<" | ">=" | "<=" | "LIKE" | "IS NULL" | "IS NOT NULL";
  value?: string | null;
}

export interface ReportQueryIn {
  columns: string[];
  filters?: ReportFilterIn[] | null;
  limit?: number;
  offset?: number;
  sort_by?: string | null;
  sort_direction?: "ASC" | "DESC";
  table_full_name: string;
}

export interface ReportResultOut {
  columns: ColumnInfoOut[];
  execution_time_ms: number;
  page: number;
  page_size: number;
  rows: unknown[][];
  total_count: number;
}

export interface RevenueByShipModeItem {
  order_count: number;
  shipmode: string;
  total_revenue: number;
}

export interface RevenueByShipModeOut {
  data: RevenueByShipModeItem[];
}

export interface RevenueByStatusItem {
  line_status: string;
  order_count: number;
  total_revenue: number;
}

export interface RevenueByStatusOut {
  data: RevenueByStatusItem[];
}

export interface SchemaOut {
  name: string;
}

export interface ServingEndpointOut {
  name: string;
}

export interface StoredProcExecuteIn {
  params: Record<string, unknown>;
  proc_id: string;
}

export interface StoredProcParamSpec {
  default?: string | null;
  label: string;
  name: string;
  options?: string[] | null;
  placeholder?: string | null;
  required?: boolean;
  type: "text" | "number" | "date" | "select";
}

export interface StoredProcResultOut {
  columns: string[];
  execution_time_ms: number;
  row_count: number;
  rows: unknown[][];
}

export interface StoredProcSpec {
  description: string;
  function_name: string;
  id: string;
  name: string;
  params: StoredProcParamSpec[];
}

export interface TableColumnsOut {
  columns: ColumnInfoOut[];
  table_full_name: string;
}

export interface TableInfoOut {
  full_name: string;
  name: string;
}

export interface User {
  active?: boolean | null;
  display_name?: string | null;
  emails?: ComplexValue[] | null;
  entitlements?: ComplexValue[] | null;
  external_id?: string | null;
  groups?: ComplexValue[] | null;
  id?: string | null;
  name?: Name | null;
  roles?: ComplexValue[] | null;
  schemas?: UserSchema[] | null;
  user_name?: string | null;
}

export const UserSchema = {
  "urn:ietf:params:scim:schemas:core:2.0:User": "urn:ietf:params:scim:schemas:core:2.0:User",
  "urn:ietf:params:scim:schemas:extension:workspace:2.0:User": "urn:ietf:params:scim:schemas:extension:workspace:2.0:User",
} as const;

export type UserSchema = (typeof UserSchema)[keyof typeof UserSchema];

export interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export interface VersionOut {
  version: string;
}

export interface WidgetDataOut {
  columns: ColumnInfoOut[];
  execution_time_ms: number;
  rows: unknown[][];
  widget_id: string;
}

export interface WidgetDataSourceIn {
  aggregation?: "SUM" | "AVG" | "COUNT" | "MIN" | "MAX" | "NONE";
  aggregation_column?: string | null;
  columns: string[];
  filters?: ReportFilterIn[] | null;
  group_by?: string | null;
  limit?: number;
  order_by?: string | null;
  order_direction?: "ASC" | "DESC";
  table_full_name: string;
}

export interface WidgetLayoutIn {
  h: number;
  w: number;
  x: number;
  y: number;
}

export interface WidgetSpec {
  color_by?: string | null;
  data_source?: WidgetDataSourceIn | null;
  id: string;
  kpi_column?: string | null;
  kpi_format?: string | null;
  kpi_label?: string | null;
  layout: WidgetLayoutIn;
  text_content?: string | null;
  title: string;
  type: "bar_chart" | "line_chart" | "pie_chart" | "table" | "kpi" | "text";
  x_axis?: string | null;
  y_axis?: string | null;
}

export interface GetCrudOrdersParams {
  page?: number;
  page_size?: number;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ApplyCrudOrdersChangesParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface CurrentUserParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ListCustomDashboardsParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface CreateCustomDashboardParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GetCustomDashboardParams {
  dashboard_id: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface UpdateCustomDashboardParams {
  dashboard_id: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface DeleteCustomDashboardParams {
  dashboard_id: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ExecuteWidgetQueryParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface DiscountByReturnflagParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface OrdersOverTimeParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface QuantityByShipinstructParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface RevenueByShipmodeParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface RevenueByStatusParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface DashboardSummaryParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GetEmbedDashboardParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GenieSendFeedbackParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GenieCreateMessageParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GenieGetQueryResultParams {
  conversation_id: string;
  message_id: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GenieStartConversationParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface DeployMetricViewParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface DeployAllMetricViewsParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GenerateMetricViewsParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ListServingEndpointsParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ListCatalogsParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ListSchemasParams {
  catalog_name: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ListTablesParams {
  catalog_name: string;
  schema_name: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ExecuteReportParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export interface GetTableColumnsParams {
  table_full_name: string;
  "X-Forwarded-Access-Token"?: string | null;
}

export interface ExecuteStoredProcParams {
  "X-Forwarded-Access-Token"?: string | null;
}

export class ApiError extends Error {
  status: number;
  statusText: string;
  body: unknown;

  constructor(status: number, statusText: string, body: unknown) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }
}

export const appConfig = async (options?: RequestInit): Promise<{ data: AppConfigOut }> => {
  const res = await fetch("/api/app-config", { ...options, method: "GET" });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const appConfigKey = () => {
  return ["/api/app-config"] as const;
};

export function useAppConfig<TData = { data: AppConfigOut }>(options?: { query?: Omit<UseQueryOptions<{ data: AppConfigOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: appConfigKey(), queryFn: () => appConfig(), ...options?.query });
}

export function useAppConfigSuspense<TData = { data: AppConfigOut }>(options?: { query?: Omit<UseSuspenseQueryOptions<{ data: AppConfigOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: appConfigKey(), queryFn: () => appConfig(), ...options?.query });
}

export const getCrudOrders = async (params?: GetCrudOrdersParams, options?: RequestInit): Promise<{ data: CrudRowsOut }> => {
  const searchParams = new URLSearchParams();
  if (params?.page != null) searchParams.set("page", String(params?.page));
  if (params?.page_size != null) searchParams.set("page_size", String(params?.page_size));
  const queryString = searchParams.toString();
  const url = queryString ? `/api/crud/orders?${queryString}` : `/api/crud/orders`;
  const res = await fetch(url, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const getCrudOrdersKey = (params?: GetCrudOrdersParams) => {
  return ["/api/crud/orders", params] as const;
};

export function useGetCrudOrders<TData = { data: CrudRowsOut }>(options?: { params?: GetCrudOrdersParams; query?: Omit<UseQueryOptions<{ data: CrudRowsOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: getCrudOrdersKey(options?.params), queryFn: () => getCrudOrders(options?.params), ...options?.query });
}

export function useGetCrudOrdersSuspense<TData = { data: CrudRowsOut }>(options?: { params?: GetCrudOrdersParams; query?: Omit<UseSuspenseQueryOptions<{ data: CrudRowsOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: getCrudOrdersKey(options?.params), queryFn: () => getCrudOrders(options?.params), ...options?.query });
}

export const applyCrudOrdersChanges = async (params?: ApplyCrudOrdersChangesParams, data: ApplyChangesIn, options?: RequestInit): Promise<{ data: ApplyChangesOut }> => {
  const res = await fetch("/api/crud/orders/apply-changes", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useApplyCrudOrdersChanges(options?: { mutation?: UseMutationOptions<{ data: ApplyChangesOut }, ApiError, { params: ApplyCrudOrdersChangesParams; data: ApplyChangesIn }> }) {
  return useMutation({ mutationFn: (vars) => applyCrudOrdersChanges(vars.params, vars.data), ...options?.mutation });
}

export const currentUser = async (params?: CurrentUserParams, options?: RequestInit): Promise<{ data: User }> => {
  const res = await fetch("/api/current-user", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const currentUserKey = (params?: CurrentUserParams) => {
  return ["/api/current-user", params] as const;
};

export function useCurrentUser<TData = { data: User }>(options?: { params?: CurrentUserParams; query?: Omit<UseQueryOptions<{ data: User }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: currentUserKey(options?.params), queryFn: () => currentUser(options?.params), ...options?.query });
}

export function useCurrentUserSuspense<TData = { data: User }>(options?: { params?: CurrentUserParams; query?: Omit<UseSuspenseQueryOptions<{ data: User }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: currentUserKey(options?.params), queryFn: () => currentUser(options?.params), ...options?.query });
}

export const listCustomDashboards = async (params?: ListCustomDashboardsParams, options?: RequestInit): Promise<{ data: DashboardListItemOut[] }> => {
  const res = await fetch("/api/dashboard-builder/dashboards", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listCustomDashboardsKey = (params?: ListCustomDashboardsParams) => {
  return ["/api/dashboard-builder/dashboards", params] as const;
};

export function useListCustomDashboards<TData = { data: DashboardListItemOut[] }>(options?: { params?: ListCustomDashboardsParams; query?: Omit<UseQueryOptions<{ data: DashboardListItemOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listCustomDashboardsKey(options?.params), queryFn: () => listCustomDashboards(options?.params), ...options?.query });
}

export function useListCustomDashboardsSuspense<TData = { data: DashboardListItemOut[] }>(options?: { params?: ListCustomDashboardsParams; query?: Omit<UseSuspenseQueryOptions<{ data: DashboardListItemOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listCustomDashboardsKey(options?.params), queryFn: () => listCustomDashboards(options?.params), ...options?.query });
}

export const createCustomDashboard = async (params?: CreateCustomDashboardParams, data: DashboardIn, options?: RequestInit): Promise<{ data: DashboardOut }> => {
  const res = await fetch("/api/dashboard-builder/dashboards", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useCreateCustomDashboard(options?: { mutation?: UseMutationOptions<{ data: DashboardOut }, ApiError, { params: CreateCustomDashboardParams; data: DashboardIn }> }) {
  return useMutation({ mutationFn: (vars) => createCustomDashboard(vars.params, vars.data), ...options?.mutation });
}

export const getCustomDashboard = async (params: GetCustomDashboardParams, options?: RequestInit): Promise<{ data: DashboardOut }> => {
  const res = await fetch(`/api/dashboard-builder/dashboards/${params.dashboard_id}`, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const getCustomDashboardKey = (params?: GetCustomDashboardParams) => {
  return ["/api/dashboard-builder/dashboards/{dashboard_id}", params] as const;
};

export function useGetCustomDashboard<TData = { data: DashboardOut }>(options?: { params?: GetCustomDashboardParams; query?: Omit<UseQueryOptions<{ data: DashboardOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: getCustomDashboardKey(options?.params), queryFn: () => getCustomDashboard(options?.params), ...options?.query });
}

export function useGetCustomDashboardSuspense<TData = { data: DashboardOut }>(options?: { params?: GetCustomDashboardParams; query?: Omit<UseSuspenseQueryOptions<{ data: DashboardOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: getCustomDashboardKey(options?.params), queryFn: () => getCustomDashboard(options?.params), ...options?.query });
}

export const updateCustomDashboard = async (params: UpdateCustomDashboardParams, data: DashboardIn, options?: RequestInit): Promise<{ data: DashboardOut }> => {
  const res = await fetch(`/api/dashboard-builder/dashboards/${params.dashboard_id}`, { ...options, method: "PUT", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useUpdateCustomDashboard(options?: { mutation?: UseMutationOptions<{ data: DashboardOut }, ApiError, { params: UpdateCustomDashboardParams; data: DashboardIn }> }) {
  return useMutation({ mutationFn: (vars) => updateCustomDashboard(vars.params, vars.data), ...options?.mutation });
}

export const deleteCustomDashboard = async (params: DeleteCustomDashboardParams, options?: RequestInit): Promise<{ data: unknown }> => {
  const res = await fetch(`/api/dashboard-builder/dashboards/${params.dashboard_id}`, { ...options, method: "DELETE", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useDeleteCustomDashboard(options?: { mutation?: UseMutationOptions<{ data: unknown }, ApiError, { params: DeleteCustomDashboardParams }> }) {
  return useMutation({ mutationFn: (vars) => deleteCustomDashboard(vars.params), ...options?.mutation });
}

export const executeWidgetQuery = async (params?: ExecuteWidgetQueryParams, data: ExecuteWidgetIn, options?: RequestInit): Promise<{ data: WidgetDataOut }> => {
  const res = await fetch("/api/dashboard-builder/execute-widget", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useExecuteWidgetQuery(options?: { mutation?: UseMutationOptions<{ data: WidgetDataOut }, ApiError, { params: ExecuteWidgetQueryParams; data: ExecuteWidgetIn }> }) {
  return useMutation({ mutationFn: (vars) => executeWidgetQuery(vars.params, vars.data), ...options?.mutation });
}

export const discountByReturnflag = async (params?: DiscountByReturnflagParams, options?: RequestInit): Promise<{ data: DiscountByReturnFlagOut }> => {
  const res = await fetch("/api/dashboard/discount-by-returnflag", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const discountByReturnflagKey = (params?: DiscountByReturnflagParams) => {
  return ["/api/dashboard/discount-by-returnflag", params] as const;
};

export function useDiscountByReturnflag<TData = { data: DiscountByReturnFlagOut }>(options?: { params?: DiscountByReturnflagParams; query?: Omit<UseQueryOptions<{ data: DiscountByReturnFlagOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: discountByReturnflagKey(options?.params), queryFn: () => discountByReturnflag(options?.params), ...options?.query });
}

export function useDiscountByReturnflagSuspense<TData = { data: DiscountByReturnFlagOut }>(options?: { params?: DiscountByReturnflagParams; query?: Omit<UseSuspenseQueryOptions<{ data: DiscountByReturnFlagOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: discountByReturnflagKey(options?.params), queryFn: () => discountByReturnflag(options?.params), ...options?.query });
}

export const ordersOverTime = async (params?: OrdersOverTimeParams, options?: RequestInit): Promise<{ data: OrdersOverTimeOut }> => {
  const res = await fetch("/api/dashboard/orders-over-time", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const ordersOverTimeKey = (params?: OrdersOverTimeParams) => {
  return ["/api/dashboard/orders-over-time", params] as const;
};

export function useOrdersOverTime<TData = { data: OrdersOverTimeOut }>(options?: { params?: OrdersOverTimeParams; query?: Omit<UseQueryOptions<{ data: OrdersOverTimeOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: ordersOverTimeKey(options?.params), queryFn: () => ordersOverTime(options?.params), ...options?.query });
}

export function useOrdersOverTimeSuspense<TData = { data: OrdersOverTimeOut }>(options?: { params?: OrdersOverTimeParams; query?: Omit<UseSuspenseQueryOptions<{ data: OrdersOverTimeOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: ordersOverTimeKey(options?.params), queryFn: () => ordersOverTime(options?.params), ...options?.query });
}

export const quantityByShipinstruct = async (params?: QuantityByShipinstructParams, options?: RequestInit): Promise<{ data: QuantityByShipInstructOut }> => {
  const res = await fetch("/api/dashboard/quantity-by-shipinstruct", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const quantityByShipinstructKey = (params?: QuantityByShipinstructParams) => {
  return ["/api/dashboard/quantity-by-shipinstruct", params] as const;
};

export function useQuantityByShipinstruct<TData = { data: QuantityByShipInstructOut }>(options?: { params?: QuantityByShipinstructParams; query?: Omit<UseQueryOptions<{ data: QuantityByShipInstructOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: quantityByShipinstructKey(options?.params), queryFn: () => quantityByShipinstruct(options?.params), ...options?.query });
}

export function useQuantityByShipinstructSuspense<TData = { data: QuantityByShipInstructOut }>(options?: { params?: QuantityByShipinstructParams; query?: Omit<UseSuspenseQueryOptions<{ data: QuantityByShipInstructOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: quantityByShipinstructKey(options?.params), queryFn: () => quantityByShipinstruct(options?.params), ...options?.query });
}

export const revenueByShipmode = async (params?: RevenueByShipmodeParams, options?: RequestInit): Promise<{ data: RevenueByShipModeOut }> => {
  const res = await fetch("/api/dashboard/revenue-by-shipmode", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const revenueByShipmodeKey = (params?: RevenueByShipmodeParams) => {
  return ["/api/dashboard/revenue-by-shipmode", params] as const;
};

export function useRevenueByShipmode<TData = { data: RevenueByShipModeOut }>(options?: { params?: RevenueByShipmodeParams; query?: Omit<UseQueryOptions<{ data: RevenueByShipModeOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: revenueByShipmodeKey(options?.params), queryFn: () => revenueByShipmode(options?.params), ...options?.query });
}

export function useRevenueByShipmodeSuspense<TData = { data: RevenueByShipModeOut }>(options?: { params?: RevenueByShipmodeParams; query?: Omit<UseSuspenseQueryOptions<{ data: RevenueByShipModeOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: revenueByShipmodeKey(options?.params), queryFn: () => revenueByShipmode(options?.params), ...options?.query });
}

export const revenueByStatus = async (params?: RevenueByStatusParams, options?: RequestInit): Promise<{ data: RevenueByStatusOut }> => {
  const res = await fetch("/api/dashboard/revenue-by-status", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const revenueByStatusKey = (params?: RevenueByStatusParams) => {
  return ["/api/dashboard/revenue-by-status", params] as const;
};

export function useRevenueByStatus<TData = { data: RevenueByStatusOut }>(options?: { params?: RevenueByStatusParams; query?: Omit<UseQueryOptions<{ data: RevenueByStatusOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: revenueByStatusKey(options?.params), queryFn: () => revenueByStatus(options?.params), ...options?.query });
}

export function useRevenueByStatusSuspense<TData = { data: RevenueByStatusOut }>(options?: { params?: RevenueByStatusParams; query?: Omit<UseSuspenseQueryOptions<{ data: RevenueByStatusOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: revenueByStatusKey(options?.params), queryFn: () => revenueByStatus(options?.params), ...options?.query });
}

export const dashboardSummary = async (params?: DashboardSummaryParams, options?: RequestInit): Promise<{ data: DashboardSummary }> => {
  const res = await fetch("/api/dashboard/summary", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const dashboardSummaryKey = (params?: DashboardSummaryParams) => {
  return ["/api/dashboard/summary", params] as const;
};

export function useDashboardSummary<TData = { data: DashboardSummary }>(options?: { params?: DashboardSummaryParams; query?: Omit<UseQueryOptions<{ data: DashboardSummary }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: dashboardSummaryKey(options?.params), queryFn: () => dashboardSummary(options?.params), ...options?.query });
}

export function useDashboardSummarySuspense<TData = { data: DashboardSummary }>(options?: { params?: DashboardSummaryParams; query?: Omit<UseSuspenseQueryOptions<{ data: DashboardSummary }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: dashboardSummaryKey(options?.params), queryFn: () => dashboardSummary(options?.params), ...options?.query });
}

export const getEmbedDashboard = async (params?: GetEmbedDashboardParams, options?: RequestInit): Promise<{ data: EmbedDashboardOut }> => {
  const res = await fetch("/api/embed-dashboard", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const getEmbedDashboardKey = (params?: GetEmbedDashboardParams) => {
  return ["/api/embed-dashboard", params] as const;
};

export function useGetEmbedDashboard<TData = { data: EmbedDashboardOut }>(options?: { params?: GetEmbedDashboardParams; query?: Omit<UseQueryOptions<{ data: EmbedDashboardOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: getEmbedDashboardKey(options?.params), queryFn: () => getEmbedDashboard(options?.params), ...options?.query });
}

export function useGetEmbedDashboardSuspense<TData = { data: EmbedDashboardOut }>(options?: { params?: GetEmbedDashboardParams; query?: Omit<UseSuspenseQueryOptions<{ data: EmbedDashboardOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: getEmbedDashboardKey(options?.params), queryFn: () => getEmbedDashboard(options?.params), ...options?.query });
}

export const genieSendFeedback = async (params?: GenieSendFeedbackParams, data: GenieFeedbackIn, options?: RequestInit): Promise<{ data: unknown }> => {
  const res = await fetch("/api/genie/feedback", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useGenieSendFeedback(options?: { mutation?: UseMutationOptions<{ data: unknown }, ApiError, { params: GenieSendFeedbackParams; data: GenieFeedbackIn }> }) {
  return useMutation({ mutationFn: (vars) => genieSendFeedback(vars.params, vars.data), ...options?.mutation });
}

export const genieCreateMessage = async (params?: GenieCreateMessageParams, data: GenieCreateMessageIn, options?: RequestInit): Promise<{ data: GenieMessageOut }> => {
  const res = await fetch("/api/genie/message", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useGenieCreateMessage(options?: { mutation?: UseMutationOptions<{ data: GenieMessageOut }, ApiError, { params: GenieCreateMessageParams; data: GenieCreateMessageIn }> }) {
  return useMutation({ mutationFn: (vars) => genieCreateMessage(vars.params, vars.data), ...options?.mutation });
}

export const genieGetQueryResult = async (params: GenieGetQueryResultParams, options?: RequestInit): Promise<{ data: GenieQueryResultOut }> => {
  const res = await fetch(`/api/genie/query-result/${params.conversation_id}/${params.message_id}`, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const genieGetQueryResultKey = (params?: GenieGetQueryResultParams) => {
  return ["/api/genie/query-result/{conversation_id}/{message_id}", params] as const;
};

export function useGenieGetQueryResult<TData = { data: GenieQueryResultOut }>(options?: { params?: GenieGetQueryResultParams; query?: Omit<UseQueryOptions<{ data: GenieQueryResultOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: genieGetQueryResultKey(options?.params), queryFn: () => genieGetQueryResult(options?.params), ...options?.query });
}

export function useGenieGetQueryResultSuspense<TData = { data: GenieQueryResultOut }>(options?: { params?: GenieGetQueryResultParams; query?: Omit<UseSuspenseQueryOptions<{ data: GenieQueryResultOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: genieGetQueryResultKey(options?.params), queryFn: () => genieGetQueryResult(options?.params), ...options?.query });
}

export const genieStartConversation = async (params?: GenieStartConversationParams, data: GenieStartConversationIn, options?: RequestInit): Promise<{ data: GenieMessageOut }> => {
  const res = await fetch("/api/genie/start", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useGenieStartConversation(options?: { mutation?: UseMutationOptions<{ data: GenieMessageOut }, ApiError, { params: GenieStartConversationParams; data: GenieStartConversationIn }> }) {
  return useMutation({ mutationFn: (vars) => genieStartConversation(vars.params, vars.data), ...options?.mutation });
}

export const deployMetricView = async (params?: DeployMetricViewParams, data: DeployMetricViewIn, options?: RequestInit): Promise<{ data: DeployResultOut }> => {
  const res = await fetch("/api/metric-view-builder/deploy", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useDeployMetricView(options?: { mutation?: UseMutationOptions<{ data: DeployResultOut }, ApiError, { params: DeployMetricViewParams; data: DeployMetricViewIn }> }) {
  return useMutation({ mutationFn: (vars) => deployMetricView(vars.params, vars.data), ...options?.mutation });
}

export const deployAllMetricViews = async (params?: DeployAllMetricViewsParams, data: DeployAllMetricViewsIn, options?: RequestInit): Promise<{ data: DeployResultOut[] }> => {
  const res = await fetch("/api/metric-view-builder/deploy-all", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useDeployAllMetricViews(options?: { mutation?: UseMutationOptions<{ data: DeployResultOut[] }, ApiError, { params: DeployAllMetricViewsParams; data: DeployAllMetricViewsIn }> }) {
  return useMutation({ mutationFn: (vars) => deployAllMetricViews(vars.params, vars.data), ...options?.mutation });
}

export const generateMetricViews = async (params?: GenerateMetricViewsParams, data: MetricViewJobIn, options?: RequestInit): Promise<{ data: unknown }> => {
  const res = await fetch("/api/metric-view-builder/generate", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useGenerateMetricViews(options?: { mutation?: UseMutationOptions<{ data: unknown }, ApiError, { params: GenerateMetricViewsParams; data: MetricViewJobIn }> }) {
  return useMutation({ mutationFn: (vars) => generateMetricViews(vars.params, vars.data), ...options?.mutation });
}

export const listServingEndpoints = async (params?: ListServingEndpointsParams, options?: RequestInit): Promise<{ data: ServingEndpointOut[] }> => {
  const res = await fetch("/api/metric-view-builder/serving-endpoints", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listServingEndpointsKey = (params?: ListServingEndpointsParams) => {
  return ["/api/metric-view-builder/serving-endpoints", params] as const;
};

export function useListServingEndpoints<TData = { data: ServingEndpointOut[] }>(options?: { params?: ListServingEndpointsParams; query?: Omit<UseQueryOptions<{ data: ServingEndpointOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listServingEndpointsKey(options?.params), queryFn: () => listServingEndpoints(options?.params), ...options?.query });
}

export function useListServingEndpointsSuspense<TData = { data: ServingEndpointOut[] }>(options?: { params?: ListServingEndpointsParams; query?: Omit<UseSuspenseQueryOptions<{ data: ServingEndpointOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listServingEndpointsKey(options?.params), queryFn: () => listServingEndpoints(options?.params), ...options?.query });
}

export const listCatalogs = async (params?: ListCatalogsParams, options?: RequestInit): Promise<{ data: CatalogOut[] }> => {
  const res = await fetch("/api/report-builder/catalogs", { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listCatalogsKey = (params?: ListCatalogsParams) => {
  return ["/api/report-builder/catalogs", params] as const;
};

export function useListCatalogs<TData = { data: CatalogOut[] }>(options?: { params?: ListCatalogsParams; query?: Omit<UseQueryOptions<{ data: CatalogOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listCatalogsKey(options?.params), queryFn: () => listCatalogs(options?.params), ...options?.query });
}

export function useListCatalogsSuspense<TData = { data: CatalogOut[] }>(options?: { params?: ListCatalogsParams; query?: Omit<UseSuspenseQueryOptions<{ data: CatalogOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listCatalogsKey(options?.params), queryFn: () => listCatalogs(options?.params), ...options?.query });
}

export const listSchemas = async (params: ListSchemasParams, options?: RequestInit): Promise<{ data: SchemaOut[] }> => {
  const res = await fetch(`/api/report-builder/catalogs/${params.catalog_name}/schemas`, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listSchemasKey = (params?: ListSchemasParams) => {
  return ["/api/report-builder/catalogs/{catalog_name}/schemas", params] as const;
};

export function useListSchemas<TData = { data: SchemaOut[] }>(options?: { params?: ListSchemasParams; query?: Omit<UseQueryOptions<{ data: SchemaOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listSchemasKey(options?.params), queryFn: () => listSchemas(options?.params), ...options?.query });
}

export function useListSchemasSuspense<TData = { data: SchemaOut[] }>(options?: { params?: ListSchemasParams; query?: Omit<UseSuspenseQueryOptions<{ data: SchemaOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listSchemasKey(options?.params), queryFn: () => listSchemas(options?.params), ...options?.query });
}

export const listTables = async (params: ListTablesParams, options?: RequestInit): Promise<{ data: TableInfoOut[] }> => {
  const res = await fetch(`/api/report-builder/catalogs/${params.catalog_name}/schemas/${params.schema_name}/tables`, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listTablesKey = (params?: ListTablesParams) => {
  return ["/api/report-builder/catalogs/{catalog_name}/schemas/{schema_name}/tables", params] as const;
};

export function useListTables<TData = { data: TableInfoOut[] }>(options?: { params?: ListTablesParams; query?: Omit<UseQueryOptions<{ data: TableInfoOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listTablesKey(options?.params), queryFn: () => listTables(options?.params), ...options?.query });
}

export function useListTablesSuspense<TData = { data: TableInfoOut[] }>(options?: { params?: ListTablesParams; query?: Omit<UseSuspenseQueryOptions<{ data: TableInfoOut[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listTablesKey(options?.params), queryFn: () => listTables(options?.params), ...options?.query });
}

export const executeReport = async (params?: ExecuteReportParams, data: ReportQueryIn, options?: RequestInit): Promise<{ data: ReportResultOut }> => {
  const res = await fetch("/api/report-builder/execute", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useExecuteReport(options?: { mutation?: UseMutationOptions<{ data: ReportResultOut }, ApiError, { params: ExecuteReportParams; data: ReportQueryIn }> }) {
  return useMutation({ mutationFn: (vars) => executeReport(vars.params, vars.data), ...options?.mutation });
}

export const getTableColumns = async (params: GetTableColumnsParams, options?: RequestInit): Promise<{ data: TableColumnsOut }> => {
  const searchParams = new URLSearchParams();
  if (params.table_full_name != null) searchParams.set("table_full_name", String(params.table_full_name));
  const queryString = searchParams.toString();
  const url = queryString ? `/api/report-builder/table-columns?${queryString}` : `/api/report-builder/table-columns`;
  const res = await fetch(url, { ...options, method: "GET", headers: { ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers } });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const getTableColumnsKey = (params?: GetTableColumnsParams) => {
  return ["/api/report-builder/table-columns", params] as const;
};

export function useGetTableColumns<TData = { data: TableColumnsOut }>(options?: { params?: GetTableColumnsParams; query?: Omit<UseQueryOptions<{ data: TableColumnsOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: getTableColumnsKey(options?.params), queryFn: () => getTableColumns(options?.params), ...options?.query });
}

export function useGetTableColumnsSuspense<TData = { data: TableColumnsOut }>(options?: { params?: GetTableColumnsParams; query?: Omit<UseSuspenseQueryOptions<{ data: TableColumnsOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: getTableColumnsKey(options?.params), queryFn: () => getTableColumns(options?.params), ...options?.query });
}

export const listStoredProcs = async (options?: RequestInit): Promise<{ data: StoredProcSpec[] }> => {
  const res = await fetch("/api/stored-procs", { ...options, method: "GET" });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const listStoredProcsKey = () => {
  return ["/api/stored-procs"] as const;
};

export function useListStoredProcs<TData = { data: StoredProcSpec[] }>(options?: { query?: Omit<UseQueryOptions<{ data: StoredProcSpec[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: listStoredProcsKey(), queryFn: () => listStoredProcs(), ...options?.query });
}

export function useListStoredProcsSuspense<TData = { data: StoredProcSpec[] }>(options?: { query?: Omit<UseSuspenseQueryOptions<{ data: StoredProcSpec[] }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: listStoredProcsKey(), queryFn: () => listStoredProcs(), ...options?.query });
}

export const executeStoredProc = async (params?: ExecuteStoredProcParams, data: StoredProcExecuteIn, options?: RequestInit): Promise<{ data: StoredProcResultOut }> => {
  const res = await fetch("/api/stored-procs/execute", { ...options, method: "POST", headers: { "Content-Type": "application/json", ...(params?.["X-Forwarded-Access-Token"] != null && { "X-Forwarded-Access-Token": params["X-Forwarded-Access-Token"] }), ...options?.headers }, body: JSON.stringify(data) });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export function useExecuteStoredProc(options?: { mutation?: UseMutationOptions<{ data: StoredProcResultOut }, ApiError, { params: ExecuteStoredProcParams; data: StoredProcExecuteIn }> }) {
  return useMutation({ mutationFn: (vars) => executeStoredProc(vars.params, vars.data), ...options?.mutation });
}

export const version = async (options?: RequestInit): Promise<{ data: VersionOut }> => {
  const res = await fetch("/api/version", { ...options, method: "GET" });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { parsed = body; }
    throw new ApiError(res.status, res.statusText, parsed);
  }
  return { data: await res.json() };
};

export const versionKey = () => {
  return ["/api/version"] as const;
};

export function useVersion<TData = { data: VersionOut }>(options?: { query?: Omit<UseQueryOptions<{ data: VersionOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useQuery({ queryKey: versionKey(), queryFn: () => version(), ...options?.query });
}

export function useVersionSuspense<TData = { data: VersionOut }>(options?: { query?: Omit<UseSuspenseQueryOptions<{ data: VersionOut }, ApiError, TData>, "queryKey" | "queryFn"> }) {
  return useSuspenseQuery({ queryKey: versionKey(), queryFn: () => version(), ...options?.query });
}

