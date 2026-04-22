/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useRef } from "react";
import {
  downloadPDFFromHTML,
  getOrgHeaderWithLogo,
  WATERMARK_STYLES,
} from "@/lib/pdfDownload";
import {
  useAssets,
  useCategories,
  useDepartments,
  reportsApi,
} from "@/hooks/useApiQuery";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatCurrency,
  generateDepreciationSchedule,
  calculateAssetDepreciation,
} from "@/lib/depreciation";
import {
  Calculator,
  Search,
  TrendingDown,
  Package,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  BarChart3,
  PieChart,
  ListFilter,
  DollarSign,
  Clock,
} from "lucide-react";
import { Asset } from "@/types";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  PieChart as RechartsPie,
  Pie,
  Cell,
} from "recharts";

const ITEMS_PER_PAGE = 8;

const PIE_COLORS = [
  "hsl(173, 58%, 39%)",
  "hsl(199, 89%, 48%)",
  "hsl(142, 71%, 45%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(270, 60%, 55%)",
];

interface AssetDepreciationRow {
  asset: Asset;
  annualDepreciation: number;
  monthlyDepreciation: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  remainingLife: number;
  isFullyDepreciated: boolean;
}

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

// Transform asset from snake_case to camelCase
const transformAsset = (
  rawAsset: any,
  categories: any[],
  departments: any[],
): Asset => {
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

export default function Depreciation() {
  const { data: rawAssets = [] } = useAssets();
  const { data: apiCategories = [] } = useCategories();
  const { data: apiDepartments = [] } = useDepartments();
  const [activeTab, setActiveTab] = useState("overview");
  // Calculator state
  const [calcCost, setCalcCost] = useState<string>("10000000");
  const [calcResidual, setCalcResidual] = useState<string>("500000");
  const [calcUsefulLife, setCalcUsefulLife] = useState<string>("5");
  const [calcRate, setCalcRate] = useState<string>("20");
  const [calcMethod, setCalcMethod] = useState<
    "straight_line" | "reducing_balance"
  >("straight_line");
  const [calcResult, setCalcResult] = useState<ReturnType<
    typeof generateDepreciationSchedule
  > | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Transform assets to include category and department names
  const transformedAssets = useMemo(() => {
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, apiCategories, apiDepartments),
    );
  }, [rawAssets, apiCategories, apiDepartments]);

  // Compute depreciation for all assets
  const assetRows: AssetDepreciationRow[] = useMemo(() => {
    if (!transformedAssets || transformedAssets.length === 0) return [];

    return transformedAssets.map((asset) => {
      try {
        const dep = calculateAssetDepreciation(asset);
        const purchaseDate = new Date(asset.purchaseDate);
        const today = new Date();
        const yearsElapsed =
          (today.getTime() - purchaseDate.getTime()) /
          (365.25 * 24 * 60 * 60 * 1000);
        const remainingLife = Math.max(0, asset.usefulLife - yearsElapsed);
        const isFullyDepreciated =
          dep.netBookValue <= asset.residualValue || remainingLife <= 0;

        return {
          asset,
          annualDepreciation: dep.annualDepreciation || 0,
          monthlyDepreciation: dep.monthlyDepreciation || 0,
          accumulatedDepreciation: dep.accumulatedDepreciation || 0,
          netBookValue: dep.netBookValue || 0,
          remainingLife,
          isFullyDepreciated,
        };
      } catch (error) {
        console.error(
          `Error calculating depreciation for asset ${asset.id}:`,
          error,
        );
        return {
          asset,
          annualDepreciation: 0,
          monthlyDepreciation: 0,
          accumulatedDepreciation: 0,
          netBookValue: asset.purchase_cost || 0,
          remainingLife: asset.usefulLife || 0,
          isFullyDepreciated: false,
        };
      }
    });
  }, [transformedAssets]);

  // Summary stats
  const totalAnnualDepreciation = assetRows.reduce(
    (s, r) => s + (r.annualDepreciation || 0),
    0,
  );
  const totalAccumulatedDepreciation = assetRows.reduce(
    (s, r) => s + (r.accumulatedDepreciation || 0),
    0,
  );
  const totalOriginalCost = assetRows.reduce(
    (s, r) => s + (r.asset.purchase_cost || 0),
    0,
  );
  const totalNBV = assetRows.reduce((s, r) => s + (r.netBookValue || 0), 0);
  const depreciatingCount = assetRows.filter(
    (r) => !r.isFullyDepreciated,
  ).length;
  const fullyDepreciatedCount = assetRows.filter(
    (r) => r.isFullyDepreciated,
  ).length;

  // Overview chart data
  const categoryChartData = useMemo(() => {
    if (!assetRows.length) return [];
    const map = new Map<
      string,
      { cost: number; nbv: number; depreciation: number }
    >();
    assetRows.forEach((r) => {
      const categoryName = r.asset.category || "Unknown";
      const existing = map.get(categoryName) || {
        cost: 0,
        nbv: 0,
        depreciation: 0,
      };
      existing.cost += r.asset.purchase_cost || 0;
      existing.nbv += r.netBookValue || 0;
      existing.depreciation += r.accumulatedDepreciation || 0;
      map.set(categoryName, existing);
    });
    return Array.from(map.entries()).map(([name, data]) => ({
      name: name.length > 18 ? name.slice(0, 16) + "…" : name,
      ...data,
    }));
  }, [assetRows]);

  const departmentChartData = useMemo(() => {
    if (!assetRows.length) return [];
    const map = new Map<
      string,
      { cost: number; nbv: number; depreciation: number }
    >();
    assetRows.forEach((r) => {
      const departmentName = r.asset.department || "Unknown";
      const existing = map.get(departmentName) || {
        cost: 0,
        nbv: 0,
        depreciation: 0,
      };
      existing.cost += r.asset.purchaseCost || 0;
      existing.nbv += r.netBookValue || 0;
      existing.depreciation += r.accumulatedDepreciation || 0;
      map.set(departmentName, existing);
    });
    return Array.from(map.entries()).map(([name, data]) => ({
      name: name.length > 18 ? name.slice(0, 16) + "…" : name,
      ...data,
    }));
  }, [assetRows]);

  const methodPieData = useMemo(() => {
    if (!assetRows.length) return [];
    const sl = assetRows.filter(
      (r) => r.asset.depreciationMethod === "straight_line",
    ).length;
    const rb = assetRows.filter(
      (r) => r.asset.depreciationMethod === "reducing_balance",
    ).length;
    const result = [];
    if (sl > 0) result.push({ name: "Straight Line", value: sl });
    if (rb > 0) result.push({ name: "Reducing Balance", value: rb });
    return result;
  }, [assetRows]);

  const statusPieData = useMemo(() => {
    const result = [];
    if (depreciatingCount > 0)
      result.push({ name: "Active", value: depreciatingCount });
    if (fullyDepreciatedCount > 0)
      result.push({ name: "Fully Depreciated", value: fullyDepreciatedCount });
    return result;
  }, [depreciatingCount, fullyDepreciatedCount]);

  // Top depreciating assets for overview
  const topDepreciatingAssets = useMemo(() => {
    return [...assetRows]
      .filter((r) => !r.isFullyDepreciated && r.annualDepreciation > 0)
      .sort((a, b) => b.annualDepreciation - a.annualDepreciation)
      .slice(0, 5);
  }, [assetRows]);

  // Filtered & sorted for table tab
  const filtered = useMemo(() => {
    let rows = assetRows;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.asset.name || "").toLowerCase().includes(q) ||
          (r.asset.serialNumber || "").toLowerCase().includes(q),
      );
    }
    if (departmentFilter !== "all")
      rows = rows.filter((r) => r.asset.department_id === departmentFilter);
    if (categoryFilter !== "all")
      rows = rows.filter((r) => r.asset.category_id === categoryFilter);
    if (methodFilter !== "all")
      rows = rows.filter((r) => r.asset.depreciationMethod === methodFilter);

    rows.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "name":
          cmp = (a.asset.name || "").localeCompare(b.asset.name || "");
          break;
        case "annual":
          cmp = (a.annualDepreciation || 0) - (b.annualDepreciation || 0);
          break;
        case "accumulated":
          cmp =
            (a.accumulatedDepreciation || 0) - (b.accumulatedDepreciation || 0);
          break;
        case "nbv":
          cmp = (a.netBookValue || 0) - (b.netBookValue || 0);
          break;
        case "remaining":
          cmp = (a.remainingLife || 0) - (b.remainingLife || 0);
          break;
        default:
          cmp = 0;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [
    assetRows,
    searchTerm,
    departmentFilter,
    categoryFilter,
    methodFilter,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const handleSort = (field: string) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const openDetail = (asset: Asset) => {
    setSelectedAsset(asset);
    setModalOpen(true);
  };

  // Detail modal data
  const selectedDepreciation = selectedAsset
    ? calculateAssetDepreciation(selectedAsset)
    : null;
  const selectedSchedule = selectedAsset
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
    if (!selectedAsset || !selectedDepreciation) return;

    // Prefer backend-generated PDF
    try {
      await reportsApi.downloadDepreciationSchedulePdf(selectedAsset.id);
      toast.success("Depreciation schedule downloaded");
      return;
    } catch (err) {
      console.warn(
        "Backend depreciation report failed, generating locally:",
        err,
      );
    }

    const scheduleRows = selectedSchedule
      .map(
        (r) => `<tr>
          <td style="padding:8px;border:1px solid #ddd;text-align:center">${r.year}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.openingValue)}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.depreciation)}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.depreciation / 12)}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.accumulatedDepreciation)}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.closingValue)}</td>
        </tr>`,
      )
      .join("");

    const formula =
      selectedAsset.depreciationMethod === "straight_line"
        ? "Annual Depreciation = (Cost - Residual Value) ÷ Useful Life"
        : `Annual Depreciation = Net Book Value × ${selectedAsset.depreciationRate || 20}%`;

    const htmlContent = `<!DOCTYPE html><html><head><title>Depreciation Report - ${selectedAsset.name}</title>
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
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
        th { background: #1e3a5f; color: white; padding: 8px; text-align: right; }
        th:first-child { text-align: center; }
        .formula { background: #f1f5f9; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 13px; }
        .footer { margin-top: 32px; border-top: 1px solid #ddd; padding-top: 12px; font-size: 11px; color: #999; text-align: center; }
      </style></head><body>
      ${getOrgHeaderWithLogo()}
      <div class="report-title">Asset Depreciation Report</div>
      <div class="header-meta">Generated on ${format(new Date(), "PPPp")}</div>
      <div class="section">
        <h2>Asset Information</h2>
        <div class="info-grid">
          <span class="label">Asset Name:</span><span class="value">${selectedAsset.name}</span>
          <span class="label">Category:</span><span class="value">${selectedAsset.category || "Unknown"}</span>
          <span class="label">Department:</span><span class="value">${selectedAsset.department || "Unknown"}</span>
          <span class="label">Serial Number:</span><span class="value">${selectedAsset.serialNumber || "N/A"}</span>
          <span class="label">Purchase Date:</span><span class="value">${format(new Date(selectedAsset.purchaseDate), "PPP")}</span>
          <span class="label">Purchase Cost:</span><span class="value">${formatCurrency(selectedAsset.purchaseCost)}</span>
          <span class="label">Useful Life:</span><span class="value">${selectedAsset.usefulLife} years</span>
          <span class="label">Residual Value:</span><span class="value">${formatCurrency(selectedAsset.residualValue)}</span>
        </div>
      </div>
      <div class="section">
        <h2>Depreciation Summary</h2>
        <div class="info-grid">
          <span class="label">Method:</span><span class="value">${selectedAsset.depreciationMethod === "straight_line" ? "Straight Line" : "Reducing Balance"}</span>
          <span class="label">Annual Depreciation:</span><span class="value">${formatCurrency(selectedDepreciation.annualDepreciation)}</span>
          <span class="label">Monthly Depreciation:</span><span class="value">${formatCurrency(selectedDepreciation.monthlyDepreciation)}</span>
          <span class="label">Accumulated Depreciation:</span><span class="value">${formatCurrency(selectedDepreciation.accumulatedDepreciation)}</span>
          <span class="label">Net Book Value:</span><span class="value">${formatCurrency(selectedDepreciation.netBookValue)}</span>
          <span class="label">Status:</span><span class="value">${selectedDepreciation.netBookValue <= selectedAsset.residualValue ? "Fully Depreciated" : "Active"}</span>
        </div>
      </div>
      <div class="section">
        <h2>Formula</h2>
        <div class="formula">${formula}</div>
      </div>
      <div class="section">
        <h2>Depreciation Schedule</h2>
        <table>
          <thead><tr><th style="text-align:center">Year</th><th>Opening Value</th><th>Annual Depr.</th><th>Monthly Depr.</th><th>Accumulated</th><th>Closing Value</th></tr></thead>
          <tbody>${scheduleRows}</tbody>
        </table>
      </div>
      <div class="footer">Asset Management System — Depreciation Management</div>
    </body></html>`;

    await downloadPDFFromHTML(
      htmlContent,
      `depreciation-report-${selectedAsset.name.replace(/\s+/g, "-").toLowerCase()}.pdf`,
    );
  };

  // Chart data for detail modal
  const scheduleChartData = selectedSchedule.map((r) => ({
    year: r.year.toString(),
    "Net Book Value": r.closingValue,
    Depreciation: r.depreciation,
    Accumulated: r.accumulatedDepreciation,
  }));

  const SortHeader = ({
    field,
    children,
  }: {
    field: string;
    children: React.ReactNode;
  }) => (
    <th
      className="cursor-pointer select-none hover:bg-muted/50 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {children}
        <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
      </div>
    </th>
  );

  const chartTooltipFormatter = (value: number) => formatCurrency(value);

  if (assetRows.length === 0 && rawAssets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Package className="h-12 w-12 text-muted-foreground/40 mb-4" />
        <h2 className="text-xl font-semibold">No Assets Found</h2>
        <p className="text-muted-foreground mt-2">
          Add assets to see depreciation calculations.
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
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Depreciation</h1>
          <p className="text-muted-foreground">
            Track and manage asset depreciation across all departments
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5 flex items-start gap-4 animate-slide-up">
          <div className="rounded-lg bg-warning/10 p-2.5">
            <TrendingDown className="h-5 w-5 text-warning" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Total Annual Depreciation
            </p>
            <p className="text-xl font-bold">
              {formatCurrency(totalAnnualDepreciation)}
            </p>
          </div>
        </div>
        <div
          className="rounded-xl border border-border bg-card p-5 flex items-start gap-4 animate-slide-up"
          style={{ animationDelay: "50ms" }}
        >
          <div className="rounded-lg bg-destructive/10 p-2.5">
            <Calculator className="h-5 w-5 text-destructive" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              Total Accumulated Depreciation
            </p>
            <p className="text-xl font-bold">
              {formatCurrency(totalAccumulatedDepreciation)}
            </p>
          </div>
        </div>
        <div
          className="rounded-xl border border-border bg-card p-5 flex items-start gap-4 animate-slide-up"
          style={{ animationDelay: "100ms" }}
        >
          <div className="rounded-lg bg-primary/10 p-2.5">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Depreciating Assets</p>
            <p className="text-xl font-bold">{depreciatingCount}</p>
          </div>
        </div>
        <div
          className="rounded-xl border border-border bg-card p-5 flex items-start gap-4 animate-slide-up"
          style={{ animationDelay: "150ms" }}
        >
          <div className="rounded-lg bg-muted p-2.5">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Fully Depreciated</p>
            <p className="text-xl font-bold">{fullyDepreciatedCount}</p>
          </div>
        </div>
      </div>

      {/* Tabs: Overview + Asset Table */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger
            value="overview"
            className="gap-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            <PieChart className="h-4 w-4" />
            Overview & Analytics
          </TabsTrigger>
          <TabsTrigger
            value="table"
            className="gap-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            <ListFilter className="h-4 w-4" />
            Asset Depreciation Table
          </TabsTrigger>
          <TabsTrigger
            value="calculator"
            className="gap-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            <Calculator className="h-4 w-4" />
            Depreciation Calculator
          </TabsTrigger>
        </TabsList>

        {/* ===== OVERVIEW TAB ===== */}
        <TabsContent value="overview" className="space-y-6 animate-fade-in">
          {/* Category & Department Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                <BarChart3 className="h-4 w-4 text-primary" />
                Depreciation by Category
              </h3>
              {categoryChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={categoryChartData} barGap={4}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="opacity-30"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`}
                    />
                    <Tooltip formatter={chartTooltipFormatter} />
                    <Legend />
                    <Bar
                      dataKey="cost"
                      name="Purchase Cost"
                      fill="hsl(199, 89%, 48%)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="nbv"
                      name="Net Book Value"
                      fill="hsl(173, 58%, 39%)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="depreciation"
                      name="Accumulated Depr."
                      fill="hsl(38, 92%, 50%)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-muted-foreground">
                  No data available
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                <BarChart3 className="h-4 w-4 text-primary" />
                Depreciation by Department
              </h3>
              {departmentChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={departmentChartData} barGap={4}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="opacity-30"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`}
                    />
                    <Tooltip formatter={chartTooltipFormatter} />
                    <Legend />
                    <Bar
                      dataKey="cost"
                      name="Purchase Cost"
                      fill="hsl(199, 89%, 48%)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="nbv"
                      name="Net Book Value"
                      fill="hsl(173, 58%, 39%)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="depreciation"
                      name="Accumulated Depr."
                      fill="hsl(38, 92%, 50%)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </div>

          {/* Pie Charts + Top Assets Row */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Method Distribution */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                <Calculator className="h-4 w-4 text-primary" />
                By Method
              </h3>
              {methodPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <RechartsPie>
                    <Pie
                      data={methodPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      {methodPieData.map((_, i) => (
                        <Cell
                          key={i}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPie>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                  No data available
                </div>
              )}
            </div>

            {/* Status Distribution */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Asset Status
              </h3>
              {statusPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <RechartsPie>
                    <Pie
                      data={statusPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      <Cell fill="hsl(142, 71%, 45%)" />
                      <Cell fill="hsl(215, 16%, 47%)" />
                    </Pie>
                    <Tooltip />
                  </RechartsPie>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                  No data available
                </div>
              )}
            </div>

            {/* Top Depreciating Assets */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                <DollarSign className="h-4 w-4 text-warning" />
                Top Depreciating Assets
              </h3>
              <div className="space-y-3">
                {topDepreciatingAssets.length > 0 ? (
                  topDepreciatingAssets.map((row, idx) => {
                    const pct =
                      (row.accumulatedDepreciation /
                        (row.asset.purchaseCost - row.asset.residualValue)) *
                      100;
                    return (
                      <div key={row.asset.id} className="group">
                        <div className="flex items-center justify-between text-sm">
                          <span
                            className="font-medium truncate max-w-[140px]"
                            title={row.asset.name}
                          >
                            {idx + 1}. {row.asset.name}
                          </span>
                          <button
                            className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => openDetail(row.asset)}
                          >
                            View
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all bg-warning"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground w-10 text-right">
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatCurrency(row.annualDepreciation)}/yr
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No depreciating assets found
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
              <Clock className="h-4 w-4 text-primary" />
              Financial Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-lg bg-muted/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  Total Original Cost
                </p>
                <p className="text-lg font-bold">
                  {formatCurrency(totalOriginalCost)}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  Total Net Book Value
                </p>
                <p className="text-lg font-bold text-primary">
                  {formatCurrency(totalNBV)}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  Total Depreciation
                </p>
                <p className="text-lg font-bold text-warning">
                  {formatCurrency(totalAccumulatedDepreciation)}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  Depreciation Rate
                </p>
                <p className="text-lg font-bold text-destructive">
                  {totalOriginalCost > 0
                    ? (
                        (totalAccumulatedDepreciation / totalOriginalCost) *
                        100
                      ).toFixed(1)
                    : 0}
                  %
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ===== ASSET TABLE TAB ===== */}
        <TabsContent value="table" className="space-y-4 animate-fade-in">
          {/* Filters */}
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9"
                />
              </div>
              <Select
                value={departmentFilter}
                onValueChange={(v) => {
                  setDepartmentFilter(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {apiDepartments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={categoryFilter}
                onValueChange={(v) => {
                  setCategoryFilter(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {apiCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={methodFilter}
                onValueChange={(v) => {
                  setMethodFilter(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="straight_line">Straight Line</SelectItem>
                  <SelectItem value="reducing_balance">
                    Reducing Balance
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Depreciation Table */}
          <div className="rounded-xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader field="name">Asset Name</SortHeader>
                    <th>Category</th>
                    <th>Department</th>
                    <th>Method</th>
                    <SortHeader field="annual">Annual Depr.</SortHeader>
                    <SortHeader field="accumulated">Accumulated</SortHeader>
                    <SortHeader field="nbv">Net Book Value</SortHeader>
                    <SortHeader field="remaining">Remaining Life</SortHeader>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No assets found matching your criteria
                      </td>
                    </tr>
                  ) : (
                    paginated.map((row) => (
                      <tr key={row.asset.id}>
                        <td className="font-medium">{row.asset.name}</td>
                        <td>{row.asset.category || "Unknown"}</td>
                        <td>{row.asset.department || "Unknown"}</td>
                        <td>
                          <Badge
                            variant="outline"
                            className="text-xs whitespace-nowrap"
                          >
                            {row.asset.depreciationMethod === "straight_line"
                              ? "Straight Line"
                              : "Reducing Balance"}
                          </Badge>
                        </td>
                        <td className="text-warning font-medium">
                          {formatCurrency(row.annualDepreciation)}
                        </td>
                        <td>{formatCurrency(row.accumulatedDepreciation)}</td>
                        <td className="font-semibold">
                          {formatCurrency(row.netBookValue)}
                        </td>
                        <td>
                          {row.remainingLife > 0
                            ? `${row.remainingLife.toFixed(1)} yrs`
                            : "—"}
                        </td>
                        <td>
                          {row.isFullyDepreciated ? (
                            <Badge variant="secondary" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Fully Depreciated
                            </Badge>
                          ) : (
                            <Badge className="gap-1 bg-success text-success-foreground hover:bg-success/90">
                              <TrendingDown className="h-3 w-3" />
                              Active
                            </Badge>
                          )}
                        </td>
                        <td>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDetail(row.asset)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of{" "}
                  {filtered.length}
                </p>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <Button
                        key={pageNum}
                        variant={
                          currentPage === pageNum ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ===== CALCULATOR TAB ===== */}
        <TabsContent value="calculator" className="space-y-6 animate-fade-in">
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Input Panel */}
            <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6 space-y-5">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-primary" />
                  Calculate Depreciation
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Enter asset details to calculate depreciation using Straight
                  Line or Reducing Balance methods.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">
                    Depreciation Method
                  </label>
                  <Select
                    value={calcMethod}
                    onValueChange={(v) =>
                      setCalcMethod(v as "straight_line" | "reducing_balance")
                    }
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="straight_line">
                        Straight Line
                      </SelectItem>
                      <SelectItem value="reducing_balance">
                        Reducing Balance
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground">
                    Asset Cost (TZS)
                  </label>
                  <Input
                    type="number"
                    className="mt-1.5"
                    value={calcCost}
                    onChange={(e) => setCalcCost(e.target.value)}
                    placeholder="e.g. 10,000,000"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground">
                    Residual Value (TZS)
                  </label>
                  <Input
                    type="number"
                    className="mt-1.5"
                    value={calcResidual}
                    onChange={(e) => setCalcResidual(e.target.value)}
                    placeholder="e.g. 500,000"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground">
                    Useful Life (Years)
                  </label>
                  <Input
                    type="number"
                    className="mt-1.5"
                    value={calcUsefulLife}
                    onChange={(e) => setCalcUsefulLife(e.target.value)}
                    placeholder="e.g. 5"
                  />
                </div>

                {calcMethod === "reducing_balance" && (
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Depreciation Rate (%)
                    </label>
                    <Input
                      type="number"
                      className="mt-1.5"
                      value={calcRate}
                      onChange={(e) => setCalcRate(e.target.value)}
                      placeholder="e.g. 20"
                    />
                  </div>
                )}

                <Button
                  className="w-full mt-2"
                  onClick={() => {
                    const cost = parseFloat(calcCost) || 0;
                    const residual = parseFloat(calcResidual) || 0;
                    const life = parseInt(calcUsefulLife) || 1;
                    const rate = parseFloat(calcRate) || 20;
                    const schedule = generateDepreciationSchedule(
                      cost,
                      residual,
                      life,
                      calcMethod,
                      rate,
                    );
                    setCalcResult(schedule);
                  }}
                >
                  <Calculator className="h-4 w-4 mr-2" />
                  Calculate
                </Button>
              </div>

              {/* Formula Card */}
              <div className="rounded-lg bg-muted/50 border border-border p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Formula
                </p>
                {calcMethod === "straight_line" ? (
                  <p className="text-sm font-mono text-foreground">
                    Annual Dep. = (Cost − Residual) ÷ Useful Life
                  </p>
                ) : (
                  <p className="text-sm font-mono text-foreground">
                    Annual Dep. = Net Book Value × Rate%
                  </p>
                )}
              </div>
            </div>

            {/* Results Panel */}
            <div className="lg:col-span-3 space-y-5">
              {!calcResult ? (
                <div className="rounded-xl border border-dashed border-border bg-card p-16 flex flex-col items-center justify-center text-center">
                  <Calculator className="h-12 w-12 text-muted-foreground/40 mb-4" />
                  <h3 className="text-lg font-semibold text-muted-foreground">
                    No Calculation Yet
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Fill in the asset details and click Calculate to see the
                    depreciation schedule.
                  </p>
                </div>
              ) : (
                <>
                  {/* Quick Summary */}
                  {(() => {
                    const cost = parseFloat(calcCost) || 0;
                    const totalDep = calcResult.reduce(
                      (s, r) => s + r.depreciation,
                      0,
                    );
                    const annualFirst = calcResult[0]?.depreciation || 0;
                    const finalNBV =
                      calcResult[calcResult.length - 1]?.closingValue || 0;
                    return (
                      <div className="grid gap-4 sm:grid-cols-4">
                        <div className="rounded-xl border border-border bg-card p-4 text-center">
                          <p className="text-xs text-muted-foreground">
                            Asset Cost
                          </p>
                          <p className="text-lg font-bold mt-1">
                            {formatCurrency(cost)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 text-center">
                          <p className="text-xs text-muted-foreground">
                            Year 1 Depreciation
                          </p>
                          <p className="text-lg font-bold mt-1">
                            {formatCurrency(annualFirst)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 text-center">
                          <p className="text-xs text-muted-foreground">
                            Total Depreciation
                          </p>
                          <p className="text-lg font-bold mt-1">
                            {formatCurrency(totalDep)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4 text-center">
                          <p className="text-xs text-muted-foreground">
                            Final NBV
                          </p>
                          <p className="text-lg font-bold mt-1">
                            {formatCurrency(finalNBV)}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Chart */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h4 className="font-semibold mb-4 text-foreground">
                      Depreciation Timeline
                    </h4>
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart
                        data={calcResult.map((r) => ({
                          year: r.year.toString(),
                          "Net Book Value": r.closingValue,
                          Depreciation: r.depreciation,
                          Accumulated: r.accumulatedDepreciation,
                        }))}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="hsl(var(--border))"
                        />
                        <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                        <YAxis
                          tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip formatter={chartTooltipFormatter} />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="Net Book Value"
                          stroke="hsl(173, 58%, 39%)"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Accumulated"
                          stroke="hsl(0, 84%, 60%)"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Depreciation"
                          stroke="hsl(38, 92%, 50%)"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Schedule Table */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-foreground">
                        Year-by-Year Schedule
                      </h4>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const cost = parseFloat(calcCost) || 0;
                          const residual = parseFloat(calcResidual) || 0;
                          const rows = calcResult
                            .map(
                              (r) => `<tr>
                          <td style="padding:8px;border:1px solid #ddd;text-align:center">${r.year}</td>
                          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.openingValue)}</td>
                          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.depreciation)}</td>
                          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.depreciation / 12)}</td>
                          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.accumulatedDepreciation)}</td>
                          <td style="padding:8px;border:1px solid #ddd;text-align:right">${formatCurrency(r.closingValue)}</td>
                        </tr>`,
                            )
                            .join("");
                          const htmlContent = `<!DOCTYPE html><html><head><title>Depreciation Calculator Report</title>
                          <style>body{font-family:'Segoe UI',sans-serif;padding:40px;color:#1a1a1a;position:relative}
                          ${WATERMARK_STYLES}
                          .org-header{text-align:center;margin-bottom:10px}.org-name{font-size:20px;font-weight:bold;color:#0d9488}.org-address{font-size:11px;color:#666;line-height:1.5}
                          .report-title{text-align:center;font-size:18px;font-weight:bold;color:#1e3a5f;margin:16px 0;padding:10px;border-top:2px solid #0d9488;border-bottom:2px solid #0d9488;text-transform:uppercase;letter-spacing:1px}
                          .header-meta{text-align:center;font-size:12px;color:#666;margin-bottom:24px}
                          .section{margin-bottom:24px}.section h2{font-size:16px;color:#1e3a5f;border-bottom:1px solid #ddd;padding-bottom:6px}.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px}.label{color:#666}.value{font-weight:600}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}th{background:#1e3a5f;color:white;padding:8px;text-align:right}th:first-child{text-align:center}.formula{background:#f1f5f9;padding:12px;border-radius:6px;font-family:monospace;font-size:13px}.footer{margin-top:32px;border-top:1px solid #ddd;padding-top:12px;font-size:11px;color:#999;text-align:center}</style></head><body>
                          ${getOrgHeaderWithLogo()}
                          <div class="report-title">Depreciation Calculator Report</div>
                          <div class="header-meta">Generated on ${format(new Date(), "PPPp")}</div>
                          <div class="section"><h2>Input Parameters</h2><div class="info-grid">
                            <span class="label">Method:</span><span class="value">${calcMethod === "straight_line" ? "Straight Line" : "Reducing Balance"}</span>
                            <span class="label">Asset Cost:</span><span class="value">${formatCurrency(cost)}</span>
                            <span class="label">Residual Value:</span><span class="value">${formatCurrency(residual)}</span>
                            <span class="label">Useful Life:</span><span class="value">${calcUsefulLife} years</span>
                            ${calcMethod === "reducing_balance" ? `<span class="label">Rate:</span><span class="value">${calcRate}%</span>` : ""}
                          </div></div>
                          <div class="section"><h2>Formula</h2><div class="formula">${calcMethod === "straight_line" ? "Annual Depreciation = (Cost − Residual Value) ÷ Useful Life" : `Annual Depreciation = Net Book Value × ${calcRate}%`}</div></div>
                          <div class="section"><h2>Depreciation Schedule</h2>
                          <table><thead><tr><th style="text-align:center">Year</th><th>Opening Value</th><th>Annual Depr.</th><th>Monthly Depr.</th><th>Accumulated</th><th>Closing Value</th></tr></thead><tbody>${rows}</tbody></table></div>
                          <div class="footer">Depreciation Calculator</div></body></html>`;
                          await downloadPDFFromHTML(
                            htmlContent,
                            "depreciation-calculator-report.pdf",
                          );
                        }}
                      >
                        <Download className="h-4 w-4 mr-1" /> Download PDF
                      </Button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/50">
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                              Year
                            </th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                              Opening Value
                            </th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                              Annual Depr.
                            </th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                              Monthly Depr.
                            </th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                              Accumulated
                            </th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                              Closing Value
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {calcResult.map((row, i) => (
                            <tr
                              key={i}
                              className="border-b border-border hover:bg-muted/30 transition-colors"
                            >
                              <td className="px-4 py-3 font-medium">
                                {row.year}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {formatCurrency(row.openingValue)}
                              </td>
                              <td className="px-4 py-3 text-right text-destructive font-medium">
                                {formatCurrency(row.depreciation)}
                              </td>
                              <td className="px-4 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.depreciation / 12)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {formatCurrency(row.accumulatedDepreciation)}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold">
                                {formatCurrency(row.closingValue)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Detail Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedAsset && selectedDepreciation && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="text-xl">
                    Depreciation Detail — {selectedAsset.name}
                  </DialogTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadPDF}
                    className="mr-6"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Download PDF
                  </Button>
                </div>
              </DialogHeader>

              <div ref={printRef} className="space-y-6">
                {/* Asset Overview */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      Purchase Cost
                    </p>
                    <p className="text-sm font-bold">
                      {formatCurrency(selectedAsset.purchaseCost)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      Net Book Value
                    </p>
                    <p className="text-sm font-bold text-primary">
                      {formatCurrency(selectedDepreciation.netBookValue)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      Accumulated Depr.
                    </p>
                    <p className="text-sm font-bold text-warning">
                      {formatCurrency(
                        selectedDepreciation.accumulatedDepreciation,
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      Residual Value
                    </p>
                    <p className="text-sm font-bold">
                      {formatCurrency(selectedAsset.residualValue)}
                    </p>
                  </div>
                </div>

                {/* Asset Info Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-sm rounded-lg border border-border p-4">
                  <div>
                    <span className="text-muted-foreground">Category:</span>{" "}
                    <span className="font-medium">
                      {selectedAsset.category || "Unknown"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Department:</span>{" "}
                    <span className="font-medium">
                      {selectedAsset.department || "Unknown"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Serial No:</span>{" "}
                    <span className="font-medium">
                      {selectedAsset.serialNumber || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      Purchase Date:
                    </span>{" "}
                    <span className="font-medium">
                      {format(new Date(selectedAsset.purchaseDate), "PPP")}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Useful Life:</span>{" "}
                    <span className="font-medium">
                      {selectedAsset.usefulLife} years
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status:</span>{" "}
                    {selectedDepreciation.netBookValue <=
                    selectedAsset.residualValue ? (
                      <Badge variant="secondary">Fully Depreciated</Badge>
                    ) : (
                      <Badge className="bg-success text-success-foreground">
                        Active
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Method & Formula */}
                <div className="rounded-lg border border-border p-4">
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-primary" />
                    Depreciation Method
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    {selectedAsset.depreciationMethod === "straight_line"
                      ? "Straight Line Method — Allocates equal depreciation expense over the useful life."
                      : `Reducing Balance Method — Applies a fixed rate (${selectedAsset.depreciationRate || 20}%) to the remaining book value each year.`}
                  </p>
                  <div className="bg-muted/50 p-3 rounded-lg font-mono text-sm">
                    {selectedAsset.depreciationMethod === "straight_line"
                      ? `Annual Depreciation = (${formatCurrency(selectedAsset.purchaseCost)} - ${formatCurrency(selectedAsset.residualValue)}) ÷ ${selectedAsset.usefulLife} = ${formatCurrency(selectedDepreciation.annualDepreciation)}`
                      : `Annual Depreciation = Net Book Value × ${selectedAsset.depreciationRate || 20}%`}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">
                        Annual Depreciation:
                      </span>{" "}
                      <span className="font-semibold text-warning">
                        {formatCurrency(
                          selectedDepreciation.annualDepreciation,
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        Monthly Depreciation:
                      </span>{" "}
                      <span className="font-semibold">
                        {formatCurrency(
                          selectedDepreciation.monthlyDepreciation,
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Depreciation Schedule Table */}
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Year-by-Year Depreciation Schedule
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Year</th>
                          <th>Opening Value</th>
                          <th>Annual Depr.</th>
                          <th>Monthly Depr.</th>
                          <th>Accumulated</th>
                          <th>Closing NBV</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedSchedule.map((row) => (
                          <tr key={row.year}>
                            <td className="font-medium">{row.year}</td>
                            <td>{formatCurrency(row.openingValue)}</td>
                            <td className="text-warning font-medium">
                              {formatCurrency(row.depreciation)}
                            </td>
                            <td>{formatCurrency(row.depreciation / 12)}</td>
                            <td>
                              {formatCurrency(row.accumulatedDepreciation)}
                            </td>
                            <td className="font-semibold">
                              {formatCurrency(row.closingValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Visual Depreciation Timeline Chart */}
                {scheduleChartData.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <TrendingDown className="h-4 w-4 text-primary" />
                      Depreciation Timeline
                    </h3>
                    <div className="rounded-lg border border-border p-4 bg-muted/20">
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={scheduleChartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            className="opacity-30"
                          />
                          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v) =>
                              `${(v / 1000000).toFixed(0)}M`
                            }
                          />
                          <Tooltip
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => `Year ${label}`}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="Net Book Value"
                            stroke="hsl(173, 58%, 39%)"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="Accumulated"
                            stroke="hsl(0, 84%, 60%)"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="Depreciation"
                            stroke="hsl(38, 92%, 50%)"
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            dot={{ r: 3 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
