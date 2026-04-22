import { useMemo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import {
  calculateTotalAssetValue,
  calculateTotalNetBookValue,
  calculateTotalDepreciation,
  formatCurrency,
  formatCurrencyCompact,
  calculateAssetDepreciation,
} from "@/lib/depreciation";
import { DollarSign, TrendingDown, BarChart3, Calculator } from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { DepreciationAlertWidget } from "@/components/widgets/DepreciationAlertWidget";
import { useAssets, useCategories, useDepartments } from "@/hooks/useApiQuery";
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
    createdAt: rawAsset.created_at,
    updatedAt: rawAsset.updated_at,
  };
};

export function AccountantDashboard() {
  // ✅ ALL hooks must be called unconditionally at the top level
  const { data: rawAssets = [], isLoading: assetsLoading } = useAssets();
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();

  // ✅ Transform assets - this useMemo is called unconditionally
  const assets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments),
    );
  }, [rawAssets, categories, departments]);

  // ✅ Calculate depreciation trend - this useMemo is called unconditionally
  const depreciationTrend = useMemo(() => {
    const monthlyData = new Map();

    assets.forEach((asset) => {
      if (!asset.purchaseDate) return;
      const date = new Date(asset.purchaseDate);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      const monthName = date.toLocaleString("default", { month: "short" });

      const { annualDepreciation } = calculateAssetDepreciation(asset);
      const existing = monthlyData.get(monthKey) || {
        month: monthName,
        depreciation: 0,
        accumulated: 0,
      };
      existing.depreciation += annualDepreciation / 12;
      monthlyData.set(monthKey, existing);
    });

    let accumulated = 0;
    const sortedMonths = Array.from(monthlyData.entries()).sort();
    const result = [];

    for (const [key, data] of sortedMonths) {
      accumulated += data.depreciation;
      result.push({
        month: data.month,
        depreciation: data.depreciation,
        accumulated: accumulated,
      });
    }

    if (result.length === 0) {
      return [
        { month: "Jan", depreciation: 0, accumulated: 0 },
        { month: "Feb", depreciation: 0, accumulated: 0 },
        { month: "Mar", depreciation: 0, accumulated: 0 },
        { month: "Apr", depreciation: 0, accumulated: 0 },
        { month: "May", depreciation: 0, accumulated: 0 },
        { month: "Jun", depreciation: 0, accumulated: 0 },
      ];
    }

    return result;
  }, [assets]);

  // ✅ Top depreciating assets - this useMemo is called unconditionally
  const topDepreciatingAssets = useMemo(() => {
    return assets
      .map((asset) => {
        const { annualDepreciation, netBookValue: nbv } =
          calculateAssetDepreciation(asset);
        return { ...asset, annualDepreciation, netBookValue: nbv };
      })
      .sort((a, b) => b.annualDepreciation - a.annualDepreciation)
      .slice(0, 5);
  }, [assets]);

  // ✅ Calculate stats
  const totalValue = calculateTotalAssetValue(assets);
  const totalDepreciation = calculateTotalDepreciation(assets);
  const netBookValue = calculateTotalNetBookValue(assets);
  const monthlyDepreciation = totalDepreciation / 12;
  const straightLineCount = assets.filter(
    (a) => a.depreciationMethod === "straight_line",
  ).length;
  const reducingBalanceCount = assets.filter(
    (a) => a.depreciationMethod === "reducing_balance",
  ).length;
  const valueRemainingPercent =
    totalValue > 0 ? (netBookValue / totalValue) * 100 : 0;

  // ✅ Loading check AFTER all hooks
  if (assetsLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Accountant Dashboard
        </h1>
        <p className="text-muted-foreground">
          Financial overview of asset depreciation and valuations
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Asset Value"
          value={formatCurrencyCompact(totalValue)}
          icon={DollarSign}
          borderColor="primary"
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
          icon={BarChart3}
          borderColor="success"
          iconClassName="bg-success/10"
        />
        <StatCard
          title="Monthly Depreciation"
          value={formatCurrencyCompact(monthlyDepreciation)}
          icon={Calculator}
          borderColor="info"
          iconClassName="bg-info/10"
        />
      </div>

      <DepreciationAlertWidget />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">
            Monthly Depreciation Trend
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={depreciationTrend}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="month"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickFormatter={(v) => formatCurrencyCompact(v)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Area
                type="monotone"
                dataKey="accumulated"
                name="Accumulated Depreciation"
                stroke="hsl(173, 58%, 39%)"
                fill="hsl(173, 58%, 39%, 0.2)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">
            Asset Valuation Overview
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Original Cost</span>
              <span className="text-xl font-bold">
                {formatCurrency(totalValue)}
              </span>
            </div>
            <div className="h-4 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-gradient-to-r from-primary to-success transition-all"
                style={{ width: `${valueRemainingPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Net Book Value: {formatCurrency(netBookValue)}
              </span>
              <span className="text-muted-foreground">
                {valueRemainingPercent.toFixed(1)}% remaining
              </span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <h4 className="font-medium">Depreciation Method Breakdown</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Straight Line</p>
                <p className="text-lg font-semibold">
                  {straightLineCount} assets
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">
                  Reducing Balance
                </p>
                <p className="text-lg font-semibold">
                  {reducingBalanceCount} assets
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
          <h3 className="mb-4 text-lg font-semibold">
            Top Depreciating Assets
          </h3>
          {topDepreciatingAssets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Asset Name</th>
                    <th>Category</th>
                    <th>Original Cost</th>
                    <th>Annual Depreciation</th>
                    <th>Net Book Value</th>
                    <th>Method</th>
                  </tr>
                </thead>
                <tbody>
                  {topDepreciatingAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td className="font-medium">{asset.name}</td>
                      <td className="text-muted-foreground">
                        {asset.category || "Unknown"}
                      </td>
                      <td>{formatCurrency(asset.purchaseCost)}</td>
                      <td className="text-warning font-medium">
                        {formatCurrency(asset.annualDepreciation)}
                      </td>
                      <td className="text-primary font-medium">
                        {formatCurrency(asset.netBookValue)}
                      </td>
                      <td className="capitalize">
                        {asset.depreciationMethod?.replace("_", " ") ||
                          "Unknown"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No assets found. Add assets to see depreciation data.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
