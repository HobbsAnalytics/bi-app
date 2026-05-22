import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense, useState, useCallback } from "react";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { useCurrentUserSuspense, useAppConfigSuspense } from "@/lib/api";
import selector from "@/lib/selector";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Mail,
  Shield,
  Users,
  AlertCircle,
  CheckCircle,
  XCircle,
  Settings,
  Copy,
  Check,
  Terminal,
} from "lucide-react";

export const Route = createFileRoute("/_sidebar/profile")({
  component: () => <Profile />,
});

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [value]);
  return (
    <button onClick={copy} className="text-muted-foreground hover:text-foreground transition-colors">
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function ConfigRow({ label, value, envVar }: { label: string; value: string | null; envVar: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground font-mono">{envVar}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <code className="text-sm font-mono bg-muted px-2 py-0.5 rounded max-w-[300px] truncate">
          {value || "—"}
        </code>
        {value && <CopyButton value={value} />}
      </div>
    </div>
  );
}

function SetupSection() {
  const { data: config } = useAppConfigSuspense(selector());

  return (
    <div className="space-y-6">
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Workspace Setup
          </CardTitle>
          <CardDescription>
            Configuration needed to run this app in a different workspace. Set these as environment
            variables in your <code className="text-xs">app.yml</code> or <code className="text-xs">.env</code> file.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1 divide-y">
          <ConfigRow label="SQL Warehouse ID" value={config.warehouse_id} envVar="HOBBS_WAREHOUSE_ID" />
          <ConfigRow label="Genie Space ID" value={config.genie_space_id} envVar="HOBBS_GENIE_SPACE_ID" />
          <ConfigRow label="Embedded Dashboard ID" value={config.embed_dashboard_id} envVar="HOBBS_EMBED_DASHBOARD_ID" />
          <ConfigRow label="CRUD Orders Table" value={config.crud_orders_table} envVar="HOBBS_CRUD_ORDERS_TABLE" />
          <ConfigRow label="Dashboard Builder Table" value={config.dashboard_builder_table} envVar="HOBBS_DASHBOARD_BUILDER_TABLE" />
          <ConfigRow label="Metric View Model" value={config.metric_view_default_model} envVar="HOBBS_METRIC_VIEW_DEFAULT_MODEL" />
        </CardContent>
      </Card>

      {config.stored_procedures.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Stored Procedures
            </CardTitle>
            <CardDescription>
              These stored procedures must exist in your workspace. Update the
              function names in the backend <code className="text-xs">router.py</code> to
              match your catalog and schema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 divide-y">
            {config.stored_procedures.map((proc) => (
              <div key={proc.id} className="flex items-start justify-between gap-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{proc.name}</p>
                  <p className="text-xs text-muted-foreground">ID: {proc.id}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <code className="text-sm font-mono bg-muted px-2 py-0.5 rounded max-w-[400px] truncate">
                    {proc.function_name}
                  </code>
                  <CopyButton value={proc.function_name} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ProfileContent() {
  const { data: user } = useCurrentUserSuspense(selector());

  const getInitials = () => {
    if (user.name?.given_name && user.name?.family_name) {
      return `${user.name.given_name[0]}${user.name.family_name[0]}`.toUpperCase();
    }
    if (user.display_name) {
      const parts = user.display_name.split(" ");
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return user.display_name.substring(0, 2).toUpperCase();
    }
    if (user.user_name) {
      return user.user_name.substring(0, 2).toUpperCase();
    }
    return "U";
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-primary/20">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <Avatar className="h-24 w-24">
              <AvatarFallback className="text-2xl font-bold bg-primary/10">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 text-center md:text-left space-y-2">
              <div className="flex items-center gap-3 justify-center md:justify-start">
                <h1 className="text-3xl font-bold">
                  {user.display_name || user.user_name || "User"}
                </h1>
                {user.active !== null && (
                  <Badge
                    variant={user.active ? "default" : "secondary"}
                    className="flex items-center gap-1"
                  >
                    {user.active ? (
                      <>
                        <CheckCircle className="h-3 w-3" />
                        Active
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" />
                        Inactive
                      </>
                    )}
                  </Badge>
                )}
              </div>
              {user.user_name && (
                <p className="text-muted-foreground">@{user.user_name}</p>
              )}
              {user.id && (
                <p className="text-xs text-muted-foreground font-mono">
                  ID: {user.id}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User Details Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Information */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
            <CardDescription>Basic user details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {user.name && (
              <>
                {user.name.given_name && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      First Name
                    </p>
                    <p className="text-lg">{user.name.given_name}</p>
                  </div>
                )}
                {user.name.family_name && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Last Name
                      </p>
                      <p className="text-lg">{user.name.family_name}</p>
                    </div>
                  </>
                )}
              </>
            )}
            {user.external_id && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    External ID
                  </p>
                  <p className="text-sm font-mono">{user.external_id}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Contact Information
            </CardTitle>
            <CardDescription>Email addresses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {user.emails && user.emails.length > 0 ? (
              user.emails.map((email, index) => (
                <div key={index}>
                  {index > 0 && <Separator className="mb-4" />}
                  <div className="flex items-center gap-2">
                    <p className="text-sm break-all">{email.value}</p>
                    {email.primary && (
                      <Badge variant="secondary" className="text-xs">
                        Primary
                      </Badge>
                    )}
                  </div>
                  {email.type && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Type: {email.type}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No email addresses available
              </p>
            )}
          </CardContent>
        </Card>

        {/* Roles */}
        {user.roles && user.roles.length > 0 && (
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Roles
              </CardTitle>
              <CardDescription>
                User roles and permissions ({user.roles.length})
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {user.roles.map((role, index) => (
                  <Badge key={index} variant="outline">
                    {role.value}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Groups */}
        {user.groups && user.groups.length > 0 && (
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Groups
              </CardTitle>
              <CardDescription>
                User group memberships ({user.groups.length})
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {user.groups.map((group, index) => (
                  <Badge key={index} variant="outline">
                    {group.display || group.value}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Entitlements */}
        {user.entitlements && user.entitlements.length > 0 && (
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Entitlements
              </CardTitle>
              <CardDescription>
                User entitlements ({user.entitlements.length})
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {user.entitlements.map((entitlement, index) => (
                  <Badge key={index} variant="secondary">
                    {entitlement.value}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Workspace Setup */}
      <Separator className="my-2" />
      <SetupSection />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Card Skeleton */}
      <Card className="border-primary/20">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="flex-1 space-y-2 text-center md:text-left">
              <Skeleton className="h-8 w-48 mx-auto md:mx-0" />
              <Skeleton className="h-4 w-32 mx-auto md:mx-0" />
              <Skeleton className="h-3 w-64 mx-auto md:mx-0" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards Skeleton */}
      <div className="grid gap-6 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="border-primary/20">
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Profile() {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ resetErrorBoundary }) => (
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Failed to Load Profile
                </CardTitle>
                <CardDescription>
                  There was an error loading your profile information. Make sure
                  the backend is running and you're authenticated.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try Again
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/">Go Home</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <Suspense fallback={<ProfileSkeleton />}>
            <ProfileContent />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
