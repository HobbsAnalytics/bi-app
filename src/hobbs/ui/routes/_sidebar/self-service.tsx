import { createFileRoute } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Database, Share2, ExternalLink, Copy, CheckCircle2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export const Route = createFileRoute("/_sidebar/self-service")({
  component: () => <SelfServiceAnalyticsPage />,
});

const TEMPLATE_SETUP_SQL = {
  crud: `-- "Write Back" page — seed a writable table from the TPC-H sample.
-- Set HOBBS_CRUD_ORDERS_TABLE in app.yml to this fully-qualified name.
CREATE TABLE IF NOT EXISTS main.default.orders_crud AS
SELECT * FROM samples.tpch.orders LIMIT 1000;`,
  storedProcs: `-- Optional — enables the "Stored Procedure" page.
-- Set HOBBS_STORED_PROCS_SCHEMA in app.yml to the catalog.schema below.
CREATE SCHEMA IF NOT EXISTS main.default;

CREATE OR REPLACE PROCEDURE main.default.analyze_orders_proc(
  IN ship_mode STRING,
  IN min_order_date DATE,
  IN max_order_date DATE,
  IN min_revenue DOUBLE
)
LANGUAGE SQL
AS
BEGIN
  SELECT o_orderpriority,
         COUNT(*) AS order_count,
         SUM(l_extendedprice * (1 - l_discount)) AS revenue
  FROM samples.tpch.orders o
  JOIN samples.tpch.lineitem l ON o.o_orderkey = l.l_orderkey
  WHERE (ship_mode IS NULL OR l_shipmode = ship_mode)
    AND (min_order_date IS NULL OR o_orderdate >= min_order_date)
    AND (max_order_date IS NULL OR o_orderdate <= max_order_date)
  GROUP BY o_orderpriority
  HAVING (min_revenue IS NULL OR revenue >= min_revenue)
  ORDER BY revenue DESC;
END;

-- Create customer_revenue_proc and supplier_performance_proc similarly,
-- following the parameters in src/hobbs/backend/router.py::_get_stored_procs.`,
};

function SelfServiceAnalyticsPage() {
  const [copied, setCopied] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Database className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Self Service Analytics</h1>
      </div>

      {/* Template Setup */}
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Template Setup
          </CardTitle>
          <CardDescription>
            First-time configuration for this app as a template. Skip what you don't need.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-sm mb-2">1. Read-only pages (already working)</h3>
            <p className="text-sm text-muted-foreground">
              Custom Dashboard, SQL Report Builder, Metric View Builder, and the starter
              templates in Custom Dashboard Builder query <code className="bg-muted px-1 rounded">samples.tpch.*</code>,
              which exists in every Databricks workspace.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">2. Writable Delta table for "Write Back"</h3>
            <p className="text-xs text-muted-foreground mb-2">
              Run this in a SQL editor, then point <code>HOBBS_CRUD_ORDERS_TABLE</code> at the result.
            </p>
            <div className="relative">
              <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">{TEMPLATE_SETUP_SQL.crud}</pre>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => copyToClipboard(TEMPLATE_SETUP_SQL.crud, "crud")}
              >
                {copied === "crud" ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">3. Genie Chat (optional)</h3>
            <p className="text-sm text-muted-foreground">
              Create a Genie space (<strong>SQL → Genie → New space</strong>), attach a SQL warehouse,
              copy the ID from the URL, and set <code>HOBBS_GENIE_SPACE_ID</code> in <code>app.yml</code>.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">4. Embedded Databricks Dashboard (optional)</h3>
            <p className="text-sm text-muted-foreground">
              Copy any AI/BI dashboard ID and set <code>HOBBS_EMBED_DASHBOARD_ID</code> in <code>app.yml</code>.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">5. Stored Procedures page (optional)</h3>
            <p className="text-xs text-muted-foreground mb-2">
              Create procs in a schema you own, then set <code>HOBBS_STORED_PROCS_SCHEMA</code>.
            </p>
            <div className="relative">
              <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">{TEMPLATE_SETUP_SQL.storedProcs}</pre>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => copyToClipboard(TEMPLATE_SETUP_SQL.storedProcs, "procs")}
              >
                {copied === "procs" ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-2">6. OAuth scopes</h3>
            <p className="text-sm text-muted-foreground">
              Scopes are declared in <code>databricks.yml</code> under{" "}
              <code>resources.apps.hobbs-app.user_api_scopes</code>. After changing them,
              run <code>databricks bundle deploy</code> and open the app in an incognito
              window to trigger a fresh consent prompt.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Welcome to Self Service Analytics</CardTitle>
          <CardDescription>
            Access data directly through SQL or request Delta Share for external use
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This page provides instructions for connecting to our data warehouse and requesting
            Delta Share access for both Databricks and non-Databricks users.
          </p>
        </CardContent>
      </Card>

      {/* SQL Warehouse Connection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Connecting to SQL Warehouse
          </CardTitle>
          <CardDescription>
            Query data directly using SQL on Databricks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Prerequisites</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Active Databricks workspace access</li>
              <li>SQL Warehouse permissions granted by your admin</li>
              <li>Databricks SQL connector or JDBC/ODBC driver</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Connection Details</h3>
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono text-muted-foreground">Warehouse ID</p>
                  <p className="text-sm font-mono">Contact your admin for warehouse ID</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard("warehouse_id", "warehouse")}
                >
                  {copied === "warehouse" ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Connection Methods</h3>
            <div className="space-y-3">
              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-sm mb-1">SQL Editor (Databricks UI)</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  The easiest way to query data directly in your browser
                </p>
                <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
                  <li>Navigate to SQL Editor in your Databricks workspace</li>
                  <li>Select the SQL Warehouse from the dropdown</li>
                  <li>Write your queries and execute</li>
                </ol>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-sm mb-1">Python (databricks-sql-connector)</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  Connect programmatically using Python
                </p>
                <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`from databricks import sql

connection = sql.connect(
    server_hostname="your-workspace.cloud.databricks.com",
    http_path="/sql/1.0/warehouses/<warehouse_id>",
    access_token="your-access-token"
)

cursor = connection.cursor()
cursor.execute("SELECT * FROM your_catalog.your_schema.your_table")
results = cursor.fetchall()`}
                </pre>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-sm mb-1">JDBC Driver</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  Java Database Connectivity driver for Java applications and BI tools
                </p>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium mb-1">Download & Setup:</p>
                    <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground ml-2">
                      <li>
                        Download from{" "}
                        <a
                          href="https://www.databricks.com/spark/jdbc-drivers-download"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          Databricks JDBC Driver page
                        </a>
                      </li>
                      <li>Add the JAR file to your application's classpath</li>
                      <li>Use driver class: <code className="bg-muted px-1">com.databricks.client.jdbc.Driver</code></li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Connection String Format:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`jdbc:databricks://your-workspace.cloud.databricks.com:443/default;
transportMode=http;
ssl=1;
httpPath=/sql/1.0/warehouses/<warehouse_id>;
AuthMech=3;
UID=token;
PWD=<your_personal_access_token>`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Java Example:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`import java.sql.*;

Class.forName("com.databricks.client.jdbc.Driver");
Connection conn = DriverManager.getConnection(
    "jdbc:databricks://...",
    "token",
    "<your_token>"
);
Statement stmt = conn.createStatement();
ResultSet rs = stmt.executeQuery("SELECT * FROM table");`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-sm mb-1">ODBC Driver</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  Open Database Connectivity driver for Windows, macOS, and Linux
                </p>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium mb-1">Download & Install:</p>
                    <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground ml-2">
                      <li>
                        Download from{" "}
                        <a
                          href="https://www.databricks.com/spark/odbc-drivers-download"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          Databricks ODBC Driver page
                        </a>
                      </li>
                      <li>Windows: Run the MSI installer</li>
                      <li>macOS: Install using DMG package</li>
                      <li>Linux: Install RPM or DEB package based on your distribution</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">DSN Configuration (Windows):</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground ml-2">
                      <li>Open ODBC Data Source Administrator</li>
                      <li>Click "Add" and select "Simba Spark ODBC Driver"</li>
                      <li>Configure connection parameters:</li>
                    </ol>
                    <div className="bg-muted p-2 rounded text-xs mt-1 space-y-1">
                      <div className="grid grid-cols-2 gap-1">
                        <span className="font-mono">Host:</span>
                        <span className="font-mono">your-workspace.cloud.databricks.com</span>
                        <span className="font-mono">Port:</span>
                        <span className="font-mono">443</span>
                        <span className="font-mono">HTTP Path:</span>
                        <span className="font-mono">/sql/1.0/warehouses/&lt;id&gt;</span>
                        <span className="font-mono">Auth Mechanism:</span>
                        <span className="font-mono">Personal Access Token</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Common BI Tools:</p>
                    <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground ml-2">
                      <li>Tableau: Use "Databricks" connector (built-in ODBC support)</li>
                      <li>Power BI: Add Databricks as a data source via ODBC</li>
                      <li>Excel: Use "From Other Sources" → "From ODBC"</li>
                      <li>DBeaver/DataGrip: Configure ODBC driver in connection settings</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <h4 className="font-medium text-sm mb-1">SQL Execution API</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  REST API for executing SQL statements programmatically
                </p>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium mb-1">Why use the API?</p>
                    <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground ml-2">
                      <li>No driver installation required - pure HTTP/REST</li>
                      <li>Works from any language with HTTP client support</li>
                      <li>Ideal for serverless functions and microservices</li>
                      <li>Supports async execution for long-running queries</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Authentication:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`Authorization: Bearer <your_personal_access_token>`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Execute Statement (POST):</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`POST https://your-workspace.cloud.databricks.com/api/2.0/sql/statements

{
  "warehouse_id": "<warehouse_id>",
  "statement": "SELECT * FROM catalog.schema.table",
  "wait_timeout": "10s"
}`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Python Example (using requests):</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`import requests
import json

url = "https://your-workspace.cloud.databricks.com/api/2.0/sql/statements"
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}
payload = {
    "warehouse_id": warehouse_id,
    "statement": "SELECT * FROM my_table LIMIT 10",
    "wait_timeout": "30s"
}

response = requests.post(url, headers=headers, json=payload)
result = response.json()

# Access results
if result["status"]["state"] == "SUCCEEDED":
    rows = result["result"]["data_array"]
    columns = [col["name"] for col in result["manifest"]["schema"]["columns"]]`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">Async Execution Pattern:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`# 1. Submit statement (returns immediately with statement_id)
response = requests.post(url, headers=headers, json={
    "warehouse_id": warehouse_id,
    "statement": "SELECT COUNT(*) FROM large_table",
    "wait_timeout": "0s"  # Don't wait
})
statement_id = response.json()["statement_id"]

# 2. Poll for results
status_url = f"{url}/{statement_id}"
while True:
    status = requests.get(status_url, headers=headers).json()
    if status["status"]["state"] in ["SUCCEEDED", "FAILED"]:
        break
    time.sleep(2)

# 3. Retrieve results
if status["status"]["state"] == "SUCCEEDED":
    results = status["result"]["data_array"]`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-1">cURL Example:</p>
                    <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`curl -X POST \\
  https://your-workspace.cloud.databricks.com/api/2.0/sql/statements \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "warehouse_id": "<warehouse_id>",
    "statement": "SELECT * FROM table LIMIT 5"
  }'`}
                    </pre>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      📚 Full API documentation:{" "}
                      <a
                        href="https://docs.databricks.com/api/workspace/statementexecution"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        SQL Statement Execution API
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delta Share */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Requesting Delta Share Access
          </CardTitle>
          <CardDescription>
            Get secure access to shared data tables via Delta Sharing protocol
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">What is Delta Share?</h3>
            <p className="text-sm text-muted-foreground">
              Delta Sharing is an open protocol for secure data sharing that allows you to share
              live data from your data lake without copying it. Recipients can access the data
              using any platform that supports Delta Sharing.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* For Databricks Users */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="text-base">For Databricks Users</CardTitle>
                <CardDescription className="text-xs">
                  If you have access to a Databricks workspace
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm mb-2">Request Process</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                    <li>
                      Contact your data admin or data governance team
                    </li>
                    <li>
                      Provide your Databricks workspace URL and email
                    </li>
                    <li>
                      Specify which catalogs/schemas/tables you need access to
                    </li>
                    <li>
                      Receive a share invitation link via email
                    </li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-2">Accessing Shared Data</h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    Once you receive the share, it will appear in your Unity Catalog:
                  </p>
                  <pre className="bg-muted p-2 rounded text-xs">
{`-- Query shared data directly
SELECT * FROM shared_catalog.schema.table

-- Create a local view
CREATE VIEW my_catalog.my_schema.my_view AS
SELECT * FROM shared_catalog.schema.table`}
                  </pre>
                </div>

                <Button variant="outline" size="sm" className="w-full">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Request Delta Share (Databricks)
                </Button>
              </CardContent>
            </Card>

            {/* For Non-Databricks Users */}
            <Card className="border-secondary/20">
              <CardHeader>
                <CardTitle className="text-base">For Non-Databricks Users</CardTitle>
                <CardDescription className="text-xs">
                  If you don't have a Databricks workspace
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm mb-2">Request Process</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                    <li>
                      Contact your data admin or data governance team
                    </li>
                    <li>
                      Provide your email and organization details
                    </li>
                    <li>
                      Specify which data you need and your use case
                    </li>
                    <li>
                      Receive a share profile file (.share credential)
                    </li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-2">Accessing Shared Data</h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    Use any Delta Sharing client (Python, pandas, Spark):
                  </p>
                  <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`import delta_sharing

# Load share profile
profile = "path/to/profile.share"
client = delta_sharing.SharingClient(profile)

# List available tables
tables = client.list_all_tables()

# Read shared data as pandas DataFrame
df = delta_sharing.load_as_pandas(
    f"{profile}#share.schema.table"
)`}
                  </pre>
                </div>

                <Button variant="outline" size="sm" className="w-full">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Request Delta Share (Open)
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-medium text-sm mb-2">Additional Resources</h4>
            <div className="space-y-1">
              <a
                href="https://docs.databricks.com/data-sharing/index.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <ExternalLink className="h-3 w-3" />
                Delta Sharing Documentation
              </a>
              <a
                href="https://github.com/delta-io/delta-sharing"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <ExternalLink className="h-3 w-3" />
                Delta Sharing Open Source Project
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Support */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Need Help?</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            If you have questions about accessing data or need assistance with connections,
            please reach out to your data team or workspace administrator.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Contact Data Team
            </Button>
            <Button variant="outline" size="sm">
              View Documentation
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
