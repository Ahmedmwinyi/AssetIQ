import { useState, useMemo, useRef } from "react";
import {
  useAssets,
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
  reportsApi,
} from "@/hooks/useApiQuery";
import { toast } from "sonner";
import {
  downloadPDFFromHTML,
  getOrgHeaderWithLogo,
  WATERMARK_STYLES,
} from "@/lib/pdfDownload";
import { StatCard } from "@/components/ui/stat-card";
import {
  calculateTotalAssetValue,
  calculateTotalNetBookValue,
  calculateTotalDepreciation,
  formatCurrency,
  formatCurrencyCompact,
  calculateAssetDepreciation,
  generateDepreciationSchedule,
} from "@/lib/depreciation";
import { Asset } from "@/types";
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  PieChart,
  Eye,
  Download,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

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
): Asset => {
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

export default function Valuation() {
  const { data: rawAssets = [] } = useAssets();
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();
  const { data: locations = [] } = useLocations();
  const { data: custodians = [] } = useCustodians();
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const printRef = useRef<HTMLDivElement>(null);

  // Transform assets to include category, department, location, custodian names
  const assets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments, locations, custodians),
    );
  }, [rawAssets, categories, departments, locations, custodians]);

  const totalValue = calculateTotalAssetValue(assets);
  const totalDepreciation = calculateTotalDepreciation(assets);
  const netBookValue = calculateTotalNetBookValue(assets);
  const depreciationPercentage =
    totalValue > 0 ? (totalDepreciation / totalValue) * 100 : 0;

  // Filtered assets
  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      (asset.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (asset.serialNumber || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (asset.department || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchesCategory =
      filterCategory === "all" || asset.category_id === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Category valuation data
  const categoryValuation = useMemo(() => {
    const categoryMap = new Map<
      string,
      { original: number; current: number; depreciation: number }
    >();

    assets.forEach((asset) => {
      const catName = asset.category || "Unknown";
      const existing = categoryMap.get(catName) || {
        original: 0,
        current: 0,
        depreciation: 0,
      };
      const { netBookValue: currentValue } = calculateAssetDepreciation(asset);

      existing.original += asset.purchaseCost || 0;
      existing.current += currentValue;
      existing.depreciation += (asset.purchaseCost || 0) - currentValue;
      categoryMap.set(catName, existing);
    });

    return Array.from(categoryMap.entries())
      .map(([name, data]) => ({
        name: name.length > 18 ? name.slice(0, 16) + "…" : name,
        original: data.original,
        current: data.current,
        depreciation: data.depreciation,
      }))
      .filter((d) => d.original > 0);
  }, [assets]);

  // Department valuation data
  const departmentValuation = useMemo(() => {
    const deptMap = new Map<
      string,
      { original: number; current: number; depreciation: number }
    >();

    assets.forEach((asset) => {
      const deptName = asset.department || "Unknown";
      const existing = deptMap.get(deptName) || {
        original: 0,
        current: 0,
        depreciation: 0,
      };
      const { netBookValue: currentValue } = calculateAssetDepreciation(asset);

      existing.original += asset.purchaseCost || 0;
      existing.current += currentValue;
      existing.depreciation += (asset.purchaseCost || 0) - currentValue;
      deptMap.set(deptName, existing);
    });

    return Array.from(deptMap.entries())
      .map(([name, data]) => ({
        name: name.length > 18 ? name.slice(0, 16) + "…" : name,
        original: data.original,
        current: data.current,
      }))
      .filter((d) => d.original > 0);
  }, [assets]);

  const handleViewAsset = (asset: Asset) => {
    setSelectedAsset(asset);
  };

  const handleDownloadValuationReport = async () => {
    try {
      await reportsApi.downloadValuationReportPdf();
      toast.success("Valuation report downloaded");
    } catch (err) {
      console.error(err);
      toast.error("Failed to download valuation report");
    }
  };

  const assetDepreciation = selectedAsset
    ? calculateAssetDepreciation(selectedAsset)
    : null;
  const depreciationSchedule = selectedAsset
    ? generateDepreciationSchedule(
        selectedAsset.purchaseCost,
        selectedAsset.residualValue,
        selectedAsset.usefulLife,
        selectedAsset.depreciationMethod,
        selectedAsset.depreciationRate,
        selectedAsset.purchaseDate,
      )
    : [];

  const handleDownloadPDF = async () => {
    if (!selectedAsset || !assetDepreciation) return;

    // Prefer backend per-asset depreciation report
    try {
      await reportsApi.downloadDepreciationSchedulePdf(selectedAsset.id);
      toast.success("Asset valuation downloaded");
      return;
    } catch (err) {
      console.warn("Backend valuation report failed, generating locally:", err);
    }

    const scheduleRows = depreciationSchedule
      .map(
        (r) => `<tr>
      <td style="padding:8px;border:1px solid #ddd;text-align:center">${r.year}</td>
      <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.openingValue)}</td>
      <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.depreciation)}</td>
      <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.accumulatedDepreciation)}</td>
      <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.closingValue)}</td>
    </tr>`,
      )
      .join("");

    const htmlContent = `<!DOCTYPE html><html><head><title>Valuation Report - ${selectedAsset.name}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a1a; position: relative; }
        ${WATERMARK_STYLES}
        .org-header { text-align: center; margin-bottom: 10px; }
        .org-name { font-size: 20px; font-weight: bold; color: #0d9488; }
        .org-address { font-size: 11px; color: #666; line-height: 1.5; }
        .report-title { text-align: center; font-size: 18px; font-weight: bold; color: #1e3a5f; margin: 16px 0; padding: 10px; border-top: 2px solid #0d9488; border-bottom: 2px solid #0d9488; text-transform: uppercase; letter-spacing: 1px; }
        .header-meta { text-align: center; font-size: 12px; color: #666; margin-bottom: 24px; }
        .section { margin-bottom: 24px; }
        .section h2 { font-size: 16px; color: #1e3a5f; border-bottom: 1px solid #ddd; padding-bottom: 6px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px; }
        .info-grid .label { color: #666; } .info-grid .value { font-weight: 600; }
        .summary-cards { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; margin-bottom: 24px; }
        .summary-card { background: #f8f9fa; border-radius: 8px; padding: 12px; text-align: center; border: 1px solid #e2e8f0; }
        .summary-card .card-label { font-size: 11px; color: #666; margin-bottom: 4px; }
        .summary-card .card-value { font-size: 16px; font-weight: 700; color: #1e3a5f; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
        th { background: #1e3a5f; color: white; padding: 8px; text-align: right; }
        th:first-child { text-align: center; }
        .footer { margin-top: 32px; border-top: 1px solid #ddd; padding-top: 12px; font-size: 11px; color: #999; text-align: center; }
      </style></head><body>
      ${getOrgHeaderWithLogo()}
      <div class="report-title">Asset Valuation Report</div>
      <div class="header-meta">Generated on ${new Date().toLocaleDateString("sw-TZ")} at ${new Date().toLocaleTimeString("sw-TZ")}</div>
      <div class="section">
        <h2>Asset Information</h2>
        <div class="info-grid">
          <span class="label">Asset Name:</span><span class="value">${selectedAsset.name}</span>
          <span class="label">Serial Number:</span><span class="value">${selectedAsset.serialNumber || "—"}</span>
          <span class="label">Category:</span><span class="value">${selectedAsset.category || "Unknown"}</span>
          <span class="label">Department:</span><span class="value">${selectedAsset.department || "Unknown"}</span>
          <span class="label">Location:</span><span class="value">${selectedAsset.location || "Unknown"}</span>
          <span class="label">Custodian:</span><span class="value">${selectedAsset.custodian || "Unknown"}</span>
          <span class="label">Status:</span><span class="value" style="text-transform:capitalize">${selectedAsset.status?.replace("_", " ") || "Unknown"}</span>
          <span class="label">Purchase Date:</span><span class="value">${new Date(selectedAsset.purchaseDate).toLocaleDateString("sw-TZ")}</span>
        </div>
      </div>
      <div class="summary-cards">
        <div class="summary-card"><div class="card-label">Purchase Cost</div><div class="card-value">${formatCurrency(selectedAsset.purchaseCost)}</div></div>
        <div class="summary-card"><div class="card-label">Accumulated Dep.</div><div class="card-value" style="color:#d97706">${formatCurrency(assetDepreciation.accumulatedDepreciation)}</div></div>
        <div class="summary-card"><div class="card-label">Net Book Value</div><div class="card-value" style="color:#0d9488">${formatCurrency(assetDepreciation.netBookValue)}</div></div>
        <div class="summary-card"><div class="card-label">Residual Value</div><div class="card-value">${formatCurrency(selectedAsset.residualValue)}</div></div>
      </div>
      <div class="section">
        <h2>Depreciation Details</h2>
        <div class="info-grid">
          <span class="label">Method:</span><span class="value" style="text-transform:capitalize">${selectedAsset.depreciationMethod?.replace("_", " ") || "Unknown"}</span>
          <span class="label">Useful Life:</span><span class="value">${selectedAsset.usefulLife} years</span>
          <span class="label">Annual Depreciation:</span><span class="value">${formatCurrency(assetDepreciation.annualDepreciation)}</span>
          <span class="label">Monthly Depreciation:</span><span class="value">${formatCurrency(assetDepreciation.monthlyDepreciation)}</span>
          ${selectedAsset.depreciationRate ? `<span class="label">Rate:</span><span class="value">${selectedAsset.depreciationRate}%</span>` : ""}
          <span class="label">Years Depreciated:</span><span class="value">${assetDepreciation.yearsDepreciated} of ${selectedAsset.usefulLife}</span>
        </div>
      </div>
      <div class="section">
        <h2>Depreciation Schedule</h2>
        <table>
          <thead>
            <tr><th style="text-align:center">Year</th><th>Opening Value</th><th>Depreciation</th><th>Accumulated Dep.</th><th>Closing Value</th></tr>
          </thead>
          <tbody>${scheduleRows}</tbody>
        </table>
      </div>
      <div class="footer">Asset Management System — Asset Valuation</div>
    </body></html>`;

    await downloadPDFFromHTML(
      htmlContent,
      `valuation-report-${selectedAsset.name.replace(/\s+/g, "-").toLowerCase()}.pdf`,
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "disposed":
        return "destructive";
      case "fully_depreciated":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Active";
      case "disposed":
        return "Disposed";
      case "fully_depreciated":
        return "Fully Depreciated";
      default:
        return status || "Unknown";
    }
  };

  if (assets.length === 0 && rawAssets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <DollarSign className="h-12 w-12 text-muted-foreground/40 mb-4" />
        <h2 className="text-xl font-semibold">No Assets Found</h2>
        <p className="text-muted-foreground mt-2">
          Add assets to see valuation reports.
        </p>
        <Button
          className="mt-4"
          onClick={() => (window.location.href = "/assets/new")}
        >
          Add New Asset
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Asset Valuation</h1>
          <p className="text-muted-foreground">
            Current value and depreciation overview of all institutional assets
          </p>
        </div>
        <Button onClick={handleDownloadValuationReport} variant="outline">
          <Download className="h-4 w-4 mr-2" /> Download Valuation Report
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Original Asset Value"
          value={formatCurrencyCompact(totalValue)}
          icon={DollarSign}
        />
        <StatCard
          title="Total Depreciation"
          value={formatCurrencyCompact(totalDepreciation)}
          icon={TrendingDown}
          iconClassName="bg-warning/10"
        />
        <StatCard
          title="Net Book Value"
          value={formatCurrencyCompact(netBookValue)}
          icon={TrendingUp}
          iconClassName="bg-success/10"
        />
        <StatCard
          title="Value Depreciated"
          value={`${depreciationPercentage.toFixed(1)}%`}
          icon={PieChart}
          iconClassName="bg-info/10"
        />
      </div>

      {/* Value Progress */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Overall Asset Value</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              Net Book Value vs Original Cost
            </span>
            <span className="font-medium">
              {totalValue > 0
                ? ((netBookValue / totalValue) * 100).toFixed(1)
                : 0}
              % remaining
            </span>
          </div>
          <div className="h-6 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-gradient-to-r from-primary to-success transition-all"
              style={{
                width: `${totalValue > 0 ? (netBookValue / totalValue) * 100 : 0}%`,
              }}
            />
          </div>
          <div className="flex justify-between text-sm">
            <span>
              <span className="inline-block w-3 h-3 rounded-full bg-muted mr-2" />
              Depreciated: {formatCurrency(totalDepreciation)}
            </span>
            <span>
              <span className="inline-block w-3 h-3 rounded-full bg-primary mr-2" />
              Book Value: {formatCurrency(netBookValue)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Valuation Chart */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Valuation by Category</h2>
          {categoryValuation.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryValuation}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Bar
                  dataKey="original"
                  name="Original Value"
                  fill="hsl(var(--muted-foreground))"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="current"
                  name="Current Value"
                  fill="hsl(173, 58%, 39%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              No category data available
            </div>
          )}
        </div>

        {/* Department Valuation Chart */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">
            Valuation by Department
          </h2>
          {departmentValuation.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={departmentValuation} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  type="number"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  width={100}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Bar
                  dataKey="original"
                  name="Original Value"
                  fill="hsl(var(--muted-foreground))"
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="current"
                  name="Current Value"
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

      {/* Individual Asset Valuation Table */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold">Individual Asset Valuation</h2>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-full sm:w-64"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset Name</th>
                <th>Serial No.</th>
                <th>Category</th>
                <th>Purchase Cost</th>
                <th>Accumulated Dep.</th>
                <th>Net Book Value</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map((asset) => {
                const dep = calculateAssetDepreciation(asset);
                return (
                  <tr key={asset.id}>
                    <td className="font-medium">{asset.name}</td>
                    <td className="text-muted-foreground">
                      {asset.serialNumber || "—"}
                    </td>
                    <td>{asset.category || "Unknown"}</td>
                    <td>{formatCurrency(asset.purchaseCost)}</td>
                    <td className="text-warning">
                      {formatCurrency(dep.accumulatedDepreciation)}
                    </td>
                    <td className="font-medium text-primary">
                      {formatCurrency(dep.netBookValue)}
                    </td>
                    <td>
                      <Badge variant={getStatusColor(asset.status) as any}>
                        {getStatusLabel(asset.status)}
                      </Badge>
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewAsset(asset)}
                      >
                        <Eye className="h-4 w-4 mr-1" /> View
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {filteredAssets.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No assets found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Valuation Summary Table */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">
          Category Valuation Details
        </h2>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Asset Count</th>
                <th>Original Value</th>
                <th>Total Depreciation</th>
                <th>Net Book Value</th>
                <th>% Depreciated</th>
              </tr>
            </thead>
            <tbody>
              {categoryValuation.map((cat) => {
                const assetCount = assets.filter(
                  (a) => (a.category || "Unknown") === cat.name,
                ).length;
                return (
                  <tr key={cat.name}>
                    <td className="font-medium">{cat.name}</td>
                    <td className="text-center">{assetCount}</td>
                    <td>{formatCurrency(cat.original)}</td>
                    <td className="text-warning">
                      {formatCurrency(cat.depreciation)}
                    </td>
                    <td className="font-medium text-primary">
                      {formatCurrency(cat.current)}
                    </td>
                    <td className="text-center">
                      {cat.original > 0
                        ? ((cat.depreciation / cat.original) * 100).toFixed(1)
                        : 0}
                      %
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-muted/50 font-semibold">
                <td>Total</td>
                <td className="text-center">{assets.length}</td>
                <td>{formatCurrency(totalValue)}</td>
                <td className="text-warning">
                  {formatCurrency(totalDepreciation)}
                </td>
                <td className="text-primary">{formatCurrency(netBookValue)}</td>
                <td className="text-center">
                  {depreciationPercentage.toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Valuation Detail Modal */}
      <Dialog
        open={!!selectedAsset}
        onOpenChange={(open) => !open && setSelectedAsset(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Valuation Details — {selectedAsset?.name}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
                  <Download className="h-4 w-4 mr-1" /> Download PDF
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>

          {selectedAsset && assetDepreciation && (
            <div ref={printRef}>
              <div className="space-y-6">
                {/* Asset Information */}
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Asset Information
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Name
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.name}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Serial Number
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.serialNumber || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Category
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.category || "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Department
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.department || "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Location
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.location || "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Custodian
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.custodian || "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Status
                      </span>
                      <Badge
                        variant={getStatusColor(selectedAsset.status) as any}
                      >
                        {getStatusLabel(selectedAsset.status)}
                      </Badge>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Purchase Date
                      </span>
                      <span className="text-sm font-medium">
                        {new Date(
                          selectedAsset.purchaseDate,
                        ).toLocaleDateString("sw-TZ")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Valuation Summary */}
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Valuation Summary
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Purchase Cost
                      </p>
                      <p className="text-lg font-bold">
                        {formatCurrency(selectedAsset.purchaseCost)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Accumulated Dep.
                      </p>
                      <p className="text-lg font-bold text-warning">
                        {formatCurrency(
                          assetDepreciation.accumulatedDepreciation,
                        )}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Net Book Value
                      </p>
                      <p className="text-lg font-bold text-primary">
                        {formatCurrency(assetDepreciation.netBookValue)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        Residual Value
                      </p>
                      <p className="text-lg font-bold">
                        {formatCurrency(selectedAsset.residualValue)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Depreciation Details */}
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Depreciation Details
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Method
                      </span>
                      <span className="text-sm font-medium capitalize">
                        {selectedAsset.depreciationMethod?.replace("_", " ") ||
                          "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Useful Life
                      </span>
                      <span className="text-sm font-medium">
                        {selectedAsset.usefulLife} years
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Annual Depreciation
                      </span>
                      <span className="text-sm font-medium">
                        {formatCurrency(assetDepreciation.annualDepreciation)}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Monthly Depreciation
                      </span>
                      <span className="text-sm font-medium">
                        {formatCurrency(assetDepreciation.monthlyDepreciation)}
                      </span>
                    </div>
                    {selectedAsset.depreciationRate && (
                      <div className="flex justify-between border-b border-dashed border-border pb-1">
                        <span className="text-sm text-muted-foreground">
                          Depreciation Rate
                        </span>
                        <span className="text-sm font-medium">
                          {selectedAsset.depreciationRate}%
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-b border-dashed border-border pb-1">
                      <span className="text-sm text-muted-foreground">
                        Years Depreciated
                      </span>
                      <span className="text-sm font-medium">
                        {assetDepreciation.yearsDepreciated} of{" "}
                        {selectedAsset.usefulLife}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Value Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-muted-foreground">
                      Value Remaining
                    </span>
                    <span className="font-medium">
                      {(
                        (assetDepreciation.netBookValue /
                          selectedAsset.purchaseCost) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-success transition-all"
                      style={{
                        width: `${(assetDepreciation.netBookValue / selectedAsset.purchaseCost) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Depreciation Schedule */}
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Depreciation Schedule
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="data-table text-sm">
                      <thead>
                        <tr>
                          <th>Year</th>
                          <th>Opening Value</th>
                          <th>Depreciation</th>
                          <th>Accumulated Dep.</th>
                          <th>Closing Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {depreciationSchedule.map((row) => (
                          <tr key={row.year}>
                            <td className="font-medium">{row.year}</td>
                            <td>{formatCurrency(row.openingValue)}</td>
                            <td className="text-warning">
                              {formatCurrency(row.depreciation)}
                            </td>
                            <td>
                              {formatCurrency(row.accumulatedDepreciation)}
                            </td>
                            <td className="font-medium text-primary">
                              {formatCurrency(row.closingValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
