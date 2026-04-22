import { useMemo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import {
  formatCurrencyCompact,
  calculateAssetDepreciation,
} from "@/lib/depreciation";
import {
  Package,
  DollarSign,
  TrendingDown,
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { DepreciationAlertWidget } from "@/components/widgets/DepreciationAlertWidget";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  useDashboardStats,
  useAssets,
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
} from "@/hooks/useApiQuery";

const COLORS = [
  "hsl(173, 58%, 39%)",
  "hsl(199, 89%, 48%)",
  "hsl(142, 71%, 45%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(280, 65%, 60%)",
];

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

// Helper function to get location name from ID
const getLocationName = (locationId: string, locations: any[]) => {
  if (!locations || !locations.length) return locationId || "Unknown";
  const location = locations.find((l) => l.id === locationId);
  return location?.name || locationId || "Unknown";
};

// Helper function to get custodian name from ID
const getCustodianName = (custodianId: string, custodians: any[]) => {
  if (!custodians || !custodians.length) return "Unknown";
  const custodian = custodians.find((c) => c.id === custodianId);
  return custodian?.name || "Unknown";
};

// Transform asset from snake_case to camelCase with resolved names
const transformAsset = (
  rawAsset: any,
  categories: any[],
  departments: any[],
  locations: any[],
  custodians: any[],
): any => {
  return {
    id: rawAsset.id,
    name: rawAsset.name || "Unnamed Asset",
    category_id: rawAsset.category_id,
    category: getCategoryName(rawAsset.category_id, categories),
    department_id: rawAsset.department_id,
    department: getDepartmentName(rawAsset.department_id, departments),
    locationId: rawAsset.location_id,
    location: getLocationName(rawAsset.location_id, locations),
    custodianId: rawAsset.custodian_id,
    custodian: getCustodianName(rawAsset.custodian_id, custodians),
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
    createdAt: rawAsset.created_at,
    updatedAt: rawAsset.updated_at,
  };
};

export function AdminDashboard() {
  // ✅ ALL hooks must be called unconditionally at the top level
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: rawAssets = [], isLoading: assetsLoading } = useAssets();
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();
  const { data: locations = [] } = useLocations();
  const { data: custodians = [] } = useCustodians();

  // ✅ Transform assets - called unconditionally
  const assets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments, locations, custodians),
    );
  }, [rawAssets, categories, departments, locations, custodians]);

  // ✅ Category data for pie chart - MUST be before loading check
  const categoryData = useMemo(() => {
    const categoryMap = new Map<string, number>();
    assets.forEach((asset) => {
      const catName = asset.category || "Unknown";
      categoryMap.set(catName, (categoryMap.get(catName) || 0) + 1);
    });
    return Array.from(categoryMap.entries())
      .map(([name, value]) => ({ name, value }))
      .filter((d) => d.value > 0);
  }, [assets]);

  // ✅ Department data for bar chart - MUST be before loading check
  const departmentData = useMemo(() => {
    const deptMap = new Map<string, { count: number; value: number }>();
    assets.forEach((asset) => {
      const deptName = asset.department || "Unknown";
      const existing = deptMap.get(deptName) || { count: 0, value: 0 };
      existing.count += 1;
      existing.value += asset.purchaseCost || 0;
      deptMap.set(deptName, existing);
    });
    return Array.from(deptMap.entries())
      .map(([name, data]) => ({ name, count: data.count, value: data.value }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [assets]);

  // ✅ Loading check AFTER all hooks
  if (statsLoading || assetsLoading) {
    return <DashboardSkeleton />;
  }

  // Calculate stats from transformed assets if API stats are not available
  const totalAssets = stats?.totalAssets ?? assets.length;
  const totalValue =
    stats?.totalAssetValue ??
    stats?.total_value ??
    assets.reduce((sum, a) => sum + (a.purchaseCost || 0), 0);
  const totalDepreciation =
    stats?.totalDepreciation ??
    stats?.total_depreciation ??
    assets.reduce((sum, a) => {
      const { accumulatedDepreciation } = calculateAssetDepreciation(a);
      return sum + (accumulatedDepreciation || 0);
    }, 0);
  const netBookValue =
    stats?.netBookValue ??
    stats?.net_book_value ??
    assets.reduce((sum, a) => {
      const { netBookValue: nbv } = calculateAssetDepreciation(a);
      return sum + (nbv || 0);
    }, 0);

  const activeAssets =
    stats?.activeAssets ?? assets.filter((a) => a.status === "active").length;
  const disposedAssets =
    stats?.disposedAssets ??
    assets.filter((a) => a.status === "disposed").length;
  const fullyDepreciatedAssets =
    stats?.fullyDepreciatedAssets ??
    assets.filter((a) => a.status === "fully_depreciated").length;

  // Calculate depreciation percentage
  const depreciationPercentage =
    totalValue > 0 ? (totalDepreciation / totalValue) * 100 : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of all institutional assets and their values
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Assets"
          value={totalAssets}
          icon={Package}
          borderColor="primary"
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          title="Total Asset Value"
          value={formatCurrencyCompact(totalValue)}
          icon={DollarSign}
          borderColor="success"
          iconClassName="bg-success/10"
        />
        <StatCard
          title="Total Depreciation"
          value={formatCurrencyCompact(totalDepreciation)}
          icon={TrendingDown}
          borderColor="warning"
          iconClassName="bg-warning/10"
        />
        <StatCard
          title="Net Book Value"
          value={formatCurrencyCompact(netBookValue)}
          icon={Building2}
          borderColor="info"
          iconClassName="bg-info/10"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
            <CheckCircle2 className="h-6 w-6 text-success" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Active Assets</p>
            <p className="text-2xl font-bold">{activeAssets}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
            <XCircle className="h-6 w-6 text-destructive" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Disposed Assets</p>
            <p className="text-2xl font-bold">{disposedAssets}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
            <AlertTriangle className="h-6 w-6 text-warning" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Fully Depreciated</p>
            <p className="text-2xl font-bold">{fullyDepreciatedAssets}</p>
          </div>
        </div>
      </div>

      {/* Depreciation Summary Card */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold">Depreciation Overview</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Value Depreciated</span>
            <span className="font-medium">
              {depreciationPercentage.toFixed(1)}% of total value
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-gradient-to-r from-warning to-destructive transition-all"
              style={{ width: `${Math.min(depreciationPercentage, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-sm">
            <span>Original Value: {formatCurrencyCompact(totalValue)}</span>
            <span>Current Value: {formatCurrencyCompact(netBookValue)}</span>
          </div>
        </div>
      </div>

      <DepreciationAlertWidget />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Assets by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name.length > 15 ? name.slice(0, 12) + "..." : name} (${(percent * 100).toFixed(0)}%)`
                  }
                  labelLine={false}
                >
                  {categoryData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value} assets`, "Count"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              No category data available
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Assets by Department</h3>
          {departmentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={departmentData} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  type="number"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  width={120}
                />
                <Tooltip
                  formatter={(value: number) => [`${value} assets`, "Count"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="hsl(173, 58%, 39%)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              No department data available
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats Summary */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold">Quick Statistics</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">
              {totalValue > 0
                ? ((netBookValue / totalValue) * 100).toFixed(1)
                : 0}
              %
            </p>
            <p className="text-xs text-muted-foreground">Value Remaining</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-warning">
              {depreciationPercentage.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">Value Depreciated</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{assets.length}</p>
            <p className="text-xs text-muted-foreground">Total Assets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{categories.length}</p>
            <p className="text-xs text-muted-foreground">Categories</p>
          </div>
        </div>
      </div>
    </div>
  );
}
