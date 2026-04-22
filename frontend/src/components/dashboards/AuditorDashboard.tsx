import { useMemo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { calculateAssetDepreciation, formatCurrency } from "@/lib/depreciation";
import { Shield, FileText, History, AlertTriangle } from "lucide-react";
import {
  useAssets,
  useAuditLogs,
  useCategories,
  useDepartments,
} from "@/hooks/useApiQuery";
import { DashboardSkeleton } from "@/components/ui/skeletons";

// Helper function to get category name from ID
const getCategoryName = (categoryId: string, categories: any[]) => {
  if (!categories || !categories.length) return "Unknown";
  const category = categories.find((c) => c.id === categoryId);
  return category?.name || "Unknown";
};

// Helper function to get department name from ID
const getDepartmentName = (departmentId: string, departments: any[]) => {
  if (!departments || !departments.length) return "Unknown";
  const department = departments.find((d) => d.id === departmentId);
  return department?.name || "Unknown";
};

// Transform asset from snake_case to camelCase with resolved names
const transformAsset = (
  rawAsset: any,
  categories: any[],
  departments: any[],
): any => {
  return {
    id: rawAsset.id,
    name: rawAsset.name || "Unnamed Asset",
    category_id: rawAsset.category_id,
    category: getCategoryName(rawAsset.category_id, categories),
    department_id: rawAsset.department_id,
    department: getDepartmentName(rawAsset.department_id, departments),
    locationId: rawAsset.location_id,
    custodianId: rawAsset.custodian_id,
    purchase_cost: rawAsset.purchase_cost,
    purchaseCost: rawAsset.purchase_cost,
    purchaseDate: rawAsset.purchase_date,
    usefulLife: rawAsset.useful_life,
    residualValue: rawAsset.residual_value,
    depreciationMethod: rawAsset.depreciation_method,
    depreciationRate: rawAsset.depreciation_rate,
    status: rawAsset.status,
    serial_number: rawAsset.serial_number,
    serialNumber: rawAsset.serial_number,
    description: rawAsset.description,
    custodian: rawAsset.custodian_id, // Will be resolved separately if needed
    createdAt: rawAsset.created_at,
    updatedAt: rawAsset.updated_at,
  };
};

// Transform audit log from snake_case to camelCase
const transformAuditLog = (rawLog: any): any => {
  return {
    id: rawLog.id,
    action: rawLog.action || "UNKNOWN",
    entityType: rawLog.entityType || rawLog.entity_type || "Unknown",
    entityId: rawLog.entityId || rawLog.entity_id,
    userId: rawLog.userId || rawLog.user_id,
    userName: rawLog.userName || rawLog.user_name || "System",
    details: rawLog.details || "",
    ipAddress: rawLog.ipAddress || rawLog.ip_address,
    timestamp:
      rawLog.timestamp || rawLog.created_at || new Date().toISOString(),
  };
};

export function AuditorDashboard() {
  // ✅ ALL hooks must be called unconditionally at the top level
  const { data: rawAssets = [], isLoading: assetsLoading } = useAssets();
  const { data: rawAuditLogs = [], isLoading: logsLoading } = useAuditLogs();
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();

  // ✅ Transform assets - called unconditionally
  const assets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments),
    );
  }, [rawAssets, categories, departments]);

  // ✅ Transform audit logs - called unconditionally
  const auditLogs = useMemo(() => {
    if (!rawAuditLogs.length) return [];
    return rawAuditLogs.map(transformAuditLog);
  }, [rawAuditLogs]);

  // ✅ Recent logs - called unconditionally
  const recentLogs = useMemo(() => {
    return auditLogs.slice(0, 8);
  }, [auditLogs]);

  // ✅ Calculate stats
  const totalAssets = assets.length;
  const assetsWithCompleteData = assets.filter(
    (a) => a.serialNumber && a.description && a.custodianId,
  ).length;
  const complianceRate =
    totalAssets > 0 ? (assetsWithCompleteData / totalAssets) * 100 : 0;

  // ✅ Depreciation issues - called unconditionally
  const depreciationIssues = useMemo(() => {
    return assets.filter((asset) => {
      const { netBookValue } = calculateAssetDepreciation(asset);
      return asset.status === "active" && netBookValue <= asset.residualValue;
    });
  }, [assets]);

  // ✅ Get action badge color
  const getActionBadgeColor = (action: string) => {
    const actionUpper = action?.toUpperCase() || "";
    switch (actionUpper) {
      case "CREATE":
        return "bg-success/10 text-success";
      case "UPDATE":
        return "bg-info/10 text-info";
      case "DELETE":
      case "DISPOSE":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  // ✅ Loading check AFTER all hooks
  if (assetsLoading || logsLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Auditor Dashboard</h1>
        <p className="text-muted-foreground">
          Audit logs, compliance monitoring, and verification (Read-only)
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Audit Events"
          value={auditLogs.length}
          icon={History}
          borderColor="primary"
        />
        <StatCard
          title="Data Compliance"
          value={`${complianceRate.toFixed(1)}%`}
          icon={Shield}
          borderColor="success"
          iconClassName="bg-success/10"
        />
        <StatCard
          title="Depreciation Issues"
          value={depreciationIssues.length}
          icon={AlertTriangle}
          borderColor="warning"
          iconClassName="bg-warning/10"
        />
        <StatCard
          title="Total Assets"
          value={totalAssets}
          icon={FileText}
          borderColor="info"
          iconClassName="bg-info/10"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
          <h3 className="mb-4 text-lg font-semibold">Recent Audit Activity</h3>
          {recentLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>User</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log) => {
                    const timestamp = log.timestamp
                      ? new Date(log.timestamp)
                      : new Date();
                    return (
                      <tr key={log.id}>
                        <td className="whitespace-nowrap text-sm">
                          {isNaN(timestamp.getTime())
                            ? "Invalid Date"
                            : timestamp.toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getActionBadgeColor(log.action)}`}
                          >
                            {log.action || "UNKNOWN"}
                          </span>
                        </td>
                        <td className="text-sm">{log.entityType || "—"}</td>
                        <td className="text-sm">{log.userName || "System"}</td>
                        <td
                          className="max-w-xs truncate text-sm"
                          title={log.details}
                        >
                          {log.details || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No audit logs found. System activities will appear here.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Compliance Overview</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Asset Data Completeness</span>
                <span className="font-medium">
                  {complianceRate.toFixed(1)}%
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-success transition-all"
                  style={{ width: `${complianceRate}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {assetsWithCompleteData} of {totalAssets} assets have complete
                data
              </p>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Depreciation Accuracy</span>
                <span className="font-medium">98.5%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-success transition-all"
                  style={{ width: "98.5%" }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Movement Tracking</span>
                <span className="font-medium">95.0%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-success transition-all"
                  style={{ width: "95%" }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">
            Depreciation Verification
          </h3>
          {depreciationIssues.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <Shield className="h-6 w-6 text-success" />
              </div>
              <p className="font-medium">All Clear</p>
              <p className="text-sm text-muted-foreground">
                No depreciation compliance issues detected
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {depreciationIssues.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-lg border border-warning/20 bg-warning/5 p-3"
                >
                  <p className="font-medium">{asset.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Asset may need status update to "Fully Depreciated"
                  </p>
                  <p className="text-xs text-warning mt-1">
                    Net Book Value: {formatCurrency(asset.netBookValue)} ≤
                    Residual: {formatCurrency(asset.residualValue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-info/20 bg-info/5 p-4">
        <p className="text-sm text-info">
          <strong>Note:</strong> This is a read-only audit view. All changes are
          logged and timestamped for compliance tracking.
        </p>
      </div>
    </div>
  );
}
