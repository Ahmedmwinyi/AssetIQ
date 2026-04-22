import { useState, useMemo, useEffect } from "react";
import {
  downloadPDFFromHTML,
  getOrgHeaderWithLogo,
  WATERMARK_STYLES,
} from "@/lib/pdfDownload";
import { useNavigate } from "react-router-dom";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, calculateAssetDepreciation } from "@/lib/depreciation";
import { Plus, Filter, Download, RefreshCw, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Asset, AssetCategory, Department, Location, Custodian } from "@/types";
import { AssetsPageSkeleton } from "@/components/ui/skeletons";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  useAssets,
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
  reportsApi,
} from "@/hooks/useApiQuery";

// Helper function to get category name by ID with better error handling
const getCategoryName = (
  categoryId: string,
  categories: AssetCategory[],
): string => {
  if (!categories || categories.length === 0) return "Loading...";
  const category = categories.find((c) => c.id === categoryId);
  if (!category) {
    console.warn(`Category not found for ID: ${categoryId}`);
    return `Unknown Category (${categoryId.substring(0, 8)}...)`;
  }
  return category.name;
};

// Helper function to get department name by ID
const getDepartmentName = (
  departmentId: string,
  departments: Department[],
): string => {
  if (!departments || departments.length === 0) return "Loading...";
  const department = departments.find((d) => d.id === departmentId);
  if (!department) {
    console.warn(`Department not found for ID: ${departmentId}`);
    return `Unknown Department (${departmentId.substring(0, 8)}...)`;
  }
  return department.name;
};

// Helper function to get location name by ID
const getLocationName = (locationId: string, locations: Location[]): string => {
  if (!locations || locations.length === 0) return "Loading...";
  if (!locationId) return "No Location";
  const location = locations.find((l) => l.id === locationId);
  if (!location) {
    console.warn(`Location not found for ID: ${locationId}`);
    // Build a display name from location parts if available
    if (typeof locationId === "string" && locationId.includes("-")) {
      return `Location (${locationId.substring(0, 8)}...)`;
    }
    return locationId;
  }
  // Return formatted location name
  const parts = [location.name];
  if (location.building) parts.push(`- ${location.building}`);
  if (location.floor) parts.push(`(Floor ${location.floor})`);
  return parts.join(" ");
};

// Helper function to get custodian name by ID
const getCustodianName = (
  custodianId: string,
  custodians: Custodian[],
): string => {
  if (!custodians || custodians.length === 0) return "Loading...";
  if (!custodianId) return "No Custodian";
  const custodian = custodians.find((c) => c.id === custodianId);
  if (!custodian) {
    console.warn(`Custodian not found for ID: ${custodianId}`);
    return `Unknown Custodian (${custodianId.substring(0, 8)}...)`;
  }
  return custodian.name;
};

// Transform snake_case API response to camelCase frontend type
const transformAsset = (rawAsset: Record<string, unknown>): Asset => ({
  id: rawAsset.id as string,
  name: rawAsset.name as string,
  category_id: rawAsset.category_id as string,
  purchase_cost: rawAsset.purchase_cost as number,
  purchaseDate: rawAsset.purchase_date as string,
  usefulLife: rawAsset.useful_life as number,
  residualValue: rawAsset.residual_value as number,
  depreciationMethod: rawAsset.depreciation_method as
    | "straight_line"
    | "reducing_balance",
  depreciationRate: rawAsset.depreciation_rate as number | undefined,
  department_id: rawAsset.department_id as string,
  locationId: rawAsset.location_id as string,
  custodianId: rawAsset.custodian_id as string,
  status: rawAsset.status as "active" | "disposed" | "fully_depreciated",
  serial_number: rawAsset.serial_number as string,
  description: rawAsset.description as string,
  createdAt: rawAsset.created_at as string,
  updatedAt: rawAsset.updated_at as string,
});

export default function Assets() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Fetch all necessary data
  const {
    data: rawAssets = [],
    isLoading: assetsLoading,
    refetch: refetchAssets,
  } = useAssets();
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    refetch: refetchCategories,
  } = useCategories();
  const {
    data: departments = [],
    isLoading: departmentsLoading,
    refetch: refetchDepartments,
  } = useDepartments();
  const {
    data: locations = [],
    isLoading: locationsLoading,
    refetch: refetchLocations,
  } = useLocations();
  const {
    data: custodians = [],
    isLoading: custodiansLoading,
    refetch: refetchCustodians,
  } = useCustodians();

  // Debug logging to check data
  useEffect(() => {
    if (rawAssets.length > 0) {
      console.log("Assets loaded:", rawAssets);
      console.log("First asset IDs:", {
        category_id: rawAssets[0]?.category_id,
        department_id: rawAssets[0]?.department_id,
        location_id: rawAssets[0]?.locationId,
        custodian_id: rawAssets[0]?.custodianId,
      });
    }
    if (categories.length > 0) {
      console.log("Categories loaded:", categories);
      console.log(
        "Category IDs:",
        categories.map((c) => ({ id: c.id, name: c.name })),
      );
    }
    if (departments.length > 0) {
      console.log("Departments loaded:", departments);
      console.log(
        "Department IDs:",
        departments.map((d) => ({ id: d.id, name: d.name })),
      );
    }
    if (locations.length > 0) {
      console.log("Locations loaded:", locations);
      console.log(
        "Location IDs:",
        locations.map((l) => ({ id: l.id, name: l.name })),
      );
    }
    if (custodians.length > 0) {
      console.log("Custodians loaded:", custodians);
    }
  }, [rawAssets, categories, departments, locations, custodians]);

  // Transform assets to match frontend type
  const assets = useMemo(() => {
    return rawAssets.map(transformAsset);
  }, [rawAssets]);

  const isLoading =
    assetsLoading ||
    categoriesLoading ||
    departmentsLoading ||
    locationsLoading ||
    custodiansLoading;
  const canEdit = user?.role === "admin" || user?.role === "asset_officer";

  const filteredAssets = assets.filter((asset) => {
    if (categoryFilter !== "all" && asset.category_id !== categoryFilter)
      return false;
    if (departmentFilter !== "all" && asset.department_id !== departmentFilter)
      return false;
    if (statusFilter !== "all" && asset.status !== statusFilter) return false;
    return true;
  });

  const handleRefresh = async () => {
    await Promise.all([
      refetchAssets(),
      refetchCategories(),
      refetchDepartments(),
      refetchLocations(),
      refetchCustodians(),
    ]);
    toast.success("All data refreshed");
  };

  const handleExport = async (exportFormat: "csv" | "pdf") => {
    if (filteredAssets.length === 0) {
      toast.warning("No data to export");
      return;
    }

    // Try backend report endpoint first; fall back to client-side generation
    try {
      if (exportFormat === "csv") {
        await reportsApi.downloadAssetRegisterCsv();
        toast.success("Asset register CSV downloaded");
        return;
      }
      if (exportFormat === "pdf") {
        await reportsApi.downloadAssetRegisterPdf();
        toast.success("Asset register PDF downloaded");
        return;
      }
    } catch (err) {
      console.warn("Backend report failed, generating locally:", err);
    }

    const headers = [
      "Name",
      "Serial Number",
      "Category",
      "Department",
      "Location",
      "Custodian",
      "Cost",
      "Book Value",
      "Status",
    ];

    if (exportFormat === "csv") {
      const rows = filteredAssets.map((a) => {
        const { netBookValue } = calculateAssetDepreciation(a);
        return [
          a.name,
          a.serial_number || "-",
          getCategoryName(a.category_id, categories),
          getDepartmentName(a.department_id, departments),
          getLocationName(a.locationId, locations),
          getCustodianName(a.custodianId, custodians),
          a.purchase_cost,
          netBookValue,
          a.status,
        ];
      });
      const csv = [headers, ...rows]
        .map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");
      const blob = new Blob(["\ufeff" + csv], {
        type: "text/csv;charset=utf-8;",
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Assets_${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Assets exported as CSV");
    } else {
      const totalCost = filteredAssets.reduce((s, a) => s + a.purchase_cost, 0);
      const totalNBV = filteredAssets.reduce((s, a) => {
        const { netBookValue } = calculateAssetDepreciation(a);
        return s + netBookValue;
      }, 0);
      const htmlContent = `<!DOCTYPE html><html><head><title>Assets Report</title>
        <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',-apple-system,sans-serif;padding:30px 40px;color:#1a1a2e;font-size:11px}
        .org-header{text-align:center;margin-bottom:10px;padding-bottom:15px;border-bottom:3px solid #0d9488}
        .org-name{font-size:20px;font-weight:700;color:#0d9488;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px}
        .org-address{font-size:11px;color:#444;line-height:1.6}
        .report-title{text-align:center;margin:15px 0}.report-title h1{font-size:18px;color:#1a1a2e;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #e0e0e0;display:inline-block;padding-bottom:4px}
        .report-title .meta{font-size:10px;color:#666;margin-top:4px}
        .summary{display:flex;gap:12px;margin:15px 0;flex-wrap:wrap}
        .summary-card{flex:1;min-width:120px;background:#f0fdfa;border:1px solid #99f6e4;border-left:4px solid #0d9488;border-radius:6px;padding:10px 14px}
        .summary-card.info{background:#eff6ff;border-color:#bfdbfe;border-left-color:#3b82f6}
        .summary-card.warning{background:#fffbeb;border-color:#fde68a;border-left-color:#f59e0b}
        .summary-card .label{font-size:9px;color:#666;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px}
        .summary-card .value{font-size:16px;font-weight:700;color:#1a1a2e}
        table{width:100%;border-collapse:collapse;margin-top:15px;font-size:10px}
        th{background:#0d9488;color:white;padding:8px 6px;text-align:left;font-weight:600;font-size:9px;text-transform:uppercase}
        th:first-child{border-radius:4px 0 0 0}th:last-child{border-radius:0 4px 0 0}
        td{padding:7px 6px;border-bottom:1px solid #e5e7eb}tr:nth-child(even){background:#f8fafc}
        .footer{margin-top:30px;text-align:center;font-size:9px;color:#888;padding-top:15px;border-top:2px solid #0d9488}
        .footer .confidential{font-weight:600;color:#0d9488;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
        ${WATERMARK_STYLES}
        @media print{body{padding:15px 20px}}@page{margin:15mm}</style></head><body>
        ${getOrgHeaderWithLogo()}
        <div class="report-title"><h1>Assets Report</h1><div class="meta">Generated: ${format(new Date(), "PPpp")}</div></div>
        <div class="summary">
          <div class="summary-card"><div class="label">Total Assets</div><div class="value">${filteredAssets.length}</div></div>
          <div class="summary-card"><div class="label">Total Cost</div><div class="value">${formatCurrency(totalCost)}</div></div>
          <div class="summary-card info"><div class="label">Net Book Value</div><div class="value">${formatCurrency(totalNBV)}</div></div>
          <div class="summary-card warning"><div class="label">Total Depreciation</div><div class="value">${formatCurrency(totalCost - totalNBV)}</div></div>
        </div>
        <table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>
        ${filteredAssets
          .map((a) => {
            const { netBookValue } = calculateAssetDepreciation(a);
            return `<tr>${[
              a.name,
              a.serial_number || "-",
              getCategoryName(a.category_id, categories),
              getDepartmentName(a.department_id, departments),
              getLocationName(a.locationId, locations),
              getCustodianName(a.custodianId, custodians),
              formatCurrency(a.purchase_cost),
              formatCurrency(netBookValue),
              a.status,
            ]
              .map((val) => `<td>${val}</td>`)
              .join("")}</tr>`;
          })
          .join("")}
        </tbody></table>
        <div class="footer"><div class="confidential">Confidential — For Official Use Only</div><p>Asset Management System</p><p>Total Records: ${filteredAssets.length}</p></div>
        </body></html>`;
      downloadPDFFromHTML(
        htmlContent,
        `Assets_${format(new Date(), "yyyy-MM-dd")}.pdf`,
      )
        .then(() => {
          toast.success("PDF downloaded successfully");
        })
        .catch(() => {
          toast.error("Failed to generate PDF");
        });
    }
  };

  const columns = [
    {
      key: "name",
      header: "Asset Name",
      sortable: true,
      render: (asset: Asset) => (
        <div>
          <p className="font-medium">{asset.name}</p>
          {asset.serial_number && (
            <p className="text-xs text-muted-foreground">
              SN: {asset.serial_number}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      render: (asset: Asset) => {
        const categoryName = getCategoryName(asset.category_id, categories);
        return (
          <span
            className={
              categoryName.startsWith("Unknown") ? "text-amber-600 text-sm" : ""
            }
          >
            {categoryName}
          </span>
        );
      },
    },
    {
      key: "department",
      header: "Department",
      sortable: true,
      render: (asset: Asset) => {
        const deptName = getDepartmentName(asset.department_id, departments);
        return (
          <span
            className={
              deptName.startsWith("Unknown") ? "text-amber-600 text-sm" : ""
            }
          >
            {deptName}
          </span>
        );
      },
    },
    {
      key: "location",
      header: "Location",
      sortable: true,
      render: (asset: Asset) => {
        const locationName = getLocationName(asset.locationId, locations);
        return (
          <span
            className={
              locationName.startsWith("Unknown") ||
              locationName === asset.locationId
                ? "text-amber-600 text-sm"
                : ""
            }
          >
            {locationName}
          </span>
        );
      },
    },
    {
      key: "custodian",
      header: "Custodian",
      sortable: true,
      render: (asset: Asset) => {
        const custodianName = getCustodianName(asset.custodianId, custodians);
        return (
          <span
            className={
              custodianName.startsWith("Unknown")
                ? "text-amber-600 text-sm"
                : ""
            }
          >
            {custodianName}
          </span>
        );
      },
    },
    {
      key: "purchaseCost",
      header: "Cost (TZS)",
      sortable: true,
      render: (asset: Asset) => formatCurrency(asset.purchase_cost),
    },
    {
      key: "netBookValue",
      header: "Book Value (TZS)",
      sortable: true,
      render: (asset: Asset) => {
        const { netBookValue } = calculateAssetDepreciation(asset);
        return (
          <span className="font-medium text-primary">
            {formatCurrency(netBookValue)}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (asset: Asset) => <StatusBadge status={asset.status} />,
    },
  ];

  // Show warning if reference data is missing
  const hasMissingReferenceData = assets.some((asset) => {
    const categoryExists = categories.some((c) => c.id === asset.category_id);
    const departmentExists = departments.some(
      (d) => d.id === asset.department_id,
    );
    const locationExists = locations.some((l) => l.id === asset.locationId);
    return !categoryExists || !departmentExists || !locationExists;
  });

  if (isLoading) return <AssetsPageSkeleton />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assets</h1>
          <p className="text-muted-foreground">
            Manage and track all institutional assets
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          {canEdit && (
            <Button onClick={() => navigate("/assets/new")}>
              <Plus className="mr-2 h-4 w-4" />
              Add Asset
            </Button>
          )}
        </div>
      </div>

      {/* Warning banner for missing reference data */}
      {hasMissingReferenceData && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-medium">Some reference data is missing</p>
            <p className="text-xs opacity-90">
              Categories, departments, locations, or custodians may not be
              properly configured in the system. Please check your reference
              data setup.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filters:</span>
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="disposed">Disposed</SelectItem>
            <SelectItem value="fully_depreciated">Fully Depreciated</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex gap-2 ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("csv")}
          >
            <Download className="mr-2 h-4 w-4" />
            CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("pdf")}
          >
            <Download className="mr-2 h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>

      <div className="text-sm text-muted-foreground">
        Showing {filteredAssets.length} of {assets.length} assets
        {hasMissingReferenceData && " (Some reference data missing)"}
      </div>

      <DataTable
        data={filteredAssets}
        columns={columns}
        searchKey="name"
        searchPlaceholder="Search assets..."
        onRowClick={(asset) => navigate(`/assets/${asset.id}`)}
      />
    </div>
  );
}
