/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from "react";
import {
  downloadPDFFromHTML,
  getOrgHeaderWithLogo,
  WATERMARK_STYLES,
} from "@/lib/pdfDownload";
import { useParams, useNavigate } from "react-router-dom";
import {
  useAsset,
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
  useUpdateAsset,
  useDisposeAsset,
} from "@/hooks/useApiQuery";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatCurrency,
  calculateAssetDepreciation,
  generateDepreciationSchedule,
} from "@/lib/depreciation";
import {
  ArrowLeft,
  Edit,
  Trash2,
  MapPin,
  User,
  Calendar,
  Tag,
  Building2,
  Download,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Helper function to get name from reference data
const getCategoryName = (categoryId: string, categories: any[]) => {
  const category = categories?.find((c) => c.id === categoryId);
  return category?.name || "Unknown Category";
};

const getDepartmentName = (departmentId: string, departments: any[]) => {
  const department = departments?.find((d) => d.id === departmentId);
  return department?.name || "Unknown Department";
};

const getLocationName = (locationId: string, locations: any[]) => {
  const location = locations?.find((l) => l.id === locationId);
  return location?.name || locationId || "Unknown Location";
};

const getCustodianName = (custodianId: string, custodians: any[]) => {
  const custodian = custodians?.find((c) => c.id === custodianId);
  return custodian?.name || "Unknown Custodian";
};

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: rawAsset, isLoading, refetch } = useAsset(id);
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();
  const { data: locations = [] } = useLocations();
  const { data: custodians = [] } = useCustodians();
  const updateAssetMutation = useUpdateAsset();
  const disposeAssetMutation = useDisposeAsset();

  const canEdit = user?.role === "admin" || user?.role === "asset_officer";

  // Transform asset from snake_case to camelCase for component use
  const asset = useMemo(() => {
    if (!rawAsset) return null;

    return {
      id: rawAsset.id,
      name: rawAsset.name,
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
      purchase_date: rawAsset.purchase_date,
      usefulLife: rawAsset.useful_life,
      useful_life: rawAsset.useful_life,
      residualValue: rawAsset.residual_value,
      residual_value: rawAsset.residual_value,
      depreciationMethod: rawAsset.depreciation_method,
      depreciation_method: rawAsset.depreciation_method,
      depreciationRate: rawAsset.depreciation_rate,
      depreciation_rate: rawAsset.depreciation_rate,
      status: rawAsset.status,
      serial_number: rawAsset.serial_number,
      serialNumber: rawAsset.serial_number,
      description: rawAsset.description,
      created_at: rawAsset.created_at,
      updated_at: rawAsset.updated_at,
    };
  }, [rawAsset, categories, departments, locations, custodians]);

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    categoryId: "",
    departmentId: "",
    locationId: "",
    custodianId: "",
    serialNumber: "",
    description: "",
    residualValue: 0,
    usefulLife: 0,
  });

  // Dispose modal state
  const [disposeOpen, setDisposeOpen] = useState(false);
  const [disposeReason, setDisposeReason] = useState("");
  const [disposeMethod, setDisposeMethod] = useState("written_off");

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner size="lg" variant="dots" text="Loading asset..." />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <h2 className="text-2xl font-bold">Asset Not Found</h2>
        <p className="text-muted-foreground">
          The requested asset could not be found.
        </p>
        <p className="text-sm text-muted-foreground mt-2">Asset ID: {id}</p>
        <Button className="mt-4" onClick={() => navigate("/assets")}>
          Back to Assets
        </Button>
      </div>
    );
  }

  const {
    annualDepreciation,
    monthlyDepreciation,
    accumulatedDepreciation,
    netBookValue,
    yearsDepreciated,
  } = calculateAssetDepreciation(asset);

  const depreciationSchedule = generateDepreciationSchedule(
    asset.purchase_cost || asset.purchaseCost,
    asset.residualValue || asset.residual_value,
    asset.usefulLife || asset.useful_life,
    asset.depreciationMethod || asset.depreciation_method,
    asset.depreciationRate || asset.depreciation_rate,
    asset.purchaseDate || asset.purchase_date,
  );

  const openEditModal = () => {
    setEditForm({
      name: asset.name,
      categoryId: asset.category_id,
      departmentId: asset.department_id,
      locationId: asset.locationId,
      custodianId: asset.custodianId,
      serialNumber: asset.serial_number || "",
      description: asset.description || "",
      residualValue: asset.residualValue || asset.residual_value,
      usefulLife: asset.usefulLife || asset.useful_life,
    });
    setEditOpen(true);
  };

  const handleEditSave = async () => {
    try {
      await updateAssetMutation.mutateAsync({
        id: asset.id,
        data: {
          name: editForm.name,
          categoryId: editForm.categoryId,
          departmentId: editForm.departmentId,
          locationId: editForm.locationId,
          custodianId: editForm.custodianId,
          serialNumber: editForm.serialNumber,
          description: editForm.description,
          residualValue: editForm.residualValue,
          usefulLife: editForm.usefulLife,
        },
      });
      toast.success("Asset updated successfully!");
      setEditOpen(false);
      refetch(); // Refresh the data
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update asset");
    }
  };

  const handleDispose = async () => {
    if (!disposeReason.trim()) {
      toast.error("Please provide a reason for disposal.");
      return;
    }
    try {
      await disposeAssetMutation.mutateAsync({
        id: asset.id,
        data: { reason: disposeReason, method: disposeMethod },
      });
      toast.success("Asset disposed successfully!");
      setDisposeOpen(false);
      setDisposeReason("");
      refetch(); // Refresh the data
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to dispose asset");
    }
  };

  const handleExportPDF = () => {
    const scheduleRows = depreciationSchedule
      .map(
        (row, i) =>
          `<tr style="${i < yearsDepreciated ? "background:#f0fdf4;" : ""}">
        <td>${row.year}</td>
        <td>${formatCurrency(row.openingValue)}</td>
        <td>${formatCurrency(row.depreciation)}</td>
        <td>${formatCurrency(row.accumulatedDepreciation)}</td>
        <td>${formatCurrency(row.closingValue)}</td>
       </tr>`,
      )
      .join("");

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Asset Details - ${asset.name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a2e; }
          .org-header { text-align: center; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 3px solid #0d9488; }
          .org-name { font-size: 20px; font-weight: 700; color: #0d9488; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px; }
          .org-address { font-size: 11px; color: #444; line-height: 1.6; }
          .header { text-align: center; margin-bottom: 30px; }
          .header h1 { font-size: 24px; color: #0d9488; }
          .header p { color: #64748b; margin-top: 4px; }
          .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
          .badge-active { background: #dcfce7; color: #166534; }
          .badge-disposed { background: #fee2e2; color: #991b1b; }
          .badge-fully_depreciated { background: #fef3c7; color: #92400e; }
          .section { margin-bottom: 24px; }
          .section h2 { font-size: 16px; font-weight: 700; color: #0d9488; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .field label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
          .field p { font-size: 14px; font-weight: 500; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { padding: 8px 12px; text-align: left; border: 1px solid #e2e8f0; }
          th { background: #0d9488; color: white; font-weight: 600; }
          tr:nth-child(even) { background: #f8fafc; }
          .summary-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; }
          .summary-row .label { color: #64748b; }
          .summary-row .value { font-weight: 600; }
          .highlight { color: #0d9488; font-size: 18px; }
          .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 2px solid #0d9488; padding-top: 12px; }
          .footer .confidential { font-weight: 600; color: #0d9488; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
          .org-logo { display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 6px; }
          ${WATERMARK_STYLES}
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        ${getOrgHeaderWithLogo()}

        <div class="header">
          <h1>${asset.name}</h1>
          <p>${asset.serial_number || "No Serial Number"} &bull; <span class="badge badge-${asset.status}">${asset.status?.replace("_", " ") || asset.status}</span></p>
        </div>

        <div class="section">
          <h2>Asset Details</h2>
          <div class="grid">
            <div class="field"><label>Category</label><p>${asset.category}</p></div>
            <div class="field"><label>Department</label><p>${asset.department}</p></div>
            <div class="field"><label>Location</label><p>${asset.location}</p></div>
            <div class="field"><label>Custodian</label><p>${asset.custodian}</p></div>
            <div class="field"><label>Purchase Date</label><p>${new Date(asset.purchaseDate || asset.purchase_date).toLocaleDateString()}</p></div>
            <div class="field"><label>Purchase Cost</label><p>${formatCurrency(asset.purchase_cost || asset.purchaseCost)}</p></div>
          </div>
          ${asset.description ? `<div class="field" style="margin-top:12px;"><label>Description</label><p>${asset.description}</p></div>` : ""}
        </div>

        <div class="section">
          <h2>Financial Summary</h2>
          <div class="summary-row"><span class="label">Purchase Cost</span><span class="value">${formatCurrency(asset.purchase_cost || asset.purchaseCost)}</span></div>
          <div class="summary-row"><span class="label">Residual Value</span><span class="value">${formatCurrency(asset.residualValue || asset.residual_value)}</span></div>
          <div class="summary-row"><span class="label">Useful Life</span><span class="value">${asset.usefulLife || asset.useful_life} years</span></div>
          <div class="summary-row"><span class="label">Depreciation Method</span><span class="value">${(asset.depreciationMethod || asset.depreciation_method)?.replace("_", " ")}</span></div>
          ${asset.depreciationRate || asset.depreciation_rate ? `<div class="summary-row"><span class="label">Depreciation Rate</span><span class="value">${asset.depreciationRate || asset.depreciation_rate}%</span></div>` : ""}
          <div class="summary-row"><span class="label">Annual Depreciation</span><span class="value">${formatCurrency(annualDepreciation)}</span></div>
          <div class="summary-row"><span class="label">Monthly Depreciation</span><span class="value">${formatCurrency(monthlyDepreciation)}</span></div>
          <div class="summary-row"><span class="label">Accumulated Depreciation</span><span class="value">${formatCurrency(accumulatedDepreciation)}</span></div>
          <div class="summary-row"><span class="label">Net Book Value</span><span class="value highlight">${formatCurrency(netBookValue)}</span></div>
          <div class="summary-row"><span class="label">Years Depreciated</span><span class="value">${yearsDepreciated} of ${asset.usefulLife || asset.useful_life}</span></div>
        </div>

        <div class="section">
          <h2>Depreciation Schedule</h2>
          <table>
            <thead><tr><th>Year</th><th>Opening Value</th><th>Depreciation</th><th>Accumulated</th><th>Closing Value</th></tr></thead>
            <tbody>${scheduleRows}</tbody>
          </table>
        </div>

        <div class="footer">
          <div class="confidential">Confidential — For Official Use Only</div>
          <p>Asset Management System</p>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    downloadPDFFromHTML(
      htmlContent,
      `Asset_${asset.name.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.pdf`,
    )
      .then(() => {
        toast.success("PDF downloaded successfully!");
      })
      .catch(() => {
        toast.error("Failed to generate PDF");
      });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/assets")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {asset.name}
              </h1>
              <StatusBadge status={asset.status} />
            </div>
            <p className="text-muted-foreground">
              {asset.serial_number || "No serial number"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportPDF}>
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" onClick={openEditModal}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
              <Button
                variant="destructive"
                onClick={() => setDisposeOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Dispose
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Info */}
        <div className="space-y-6 lg:col-span-2">
          {/* Basic Details */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Asset Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Tag className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <p className="font-medium">{asset.category}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
                  <Building2 className="h-5 w-5 text-info" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{asset.department}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                  <MapPin className="h-5 w-5 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="font-medium">{asset.location}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                  <User className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Custodian</p>
                  <p className="font-medium">{asset.custodian}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Purchase Date</p>
                  <p className="font-medium">
                    {new Date(
                      asset.purchaseDate || asset.purchase_date,
                    ).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
            {asset.description && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="mt-1">{asset.description}</p>
              </div>
            )}
          </div>

          {/* Depreciation Schedule */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Depreciation Schedule
            </h2>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Opening Value</th>
                    <th>Depreciation</th>
                    <th>Accumulated</th>
                    <th>Closing Value</th>
                  </tr>
                </thead>
                <tbody>
                  {depreciationSchedule.map((row, index) => (
                    <tr
                      key={row.year}
                      className={index < yearsDepreciated ? "bg-muted/30" : ""}
                    >
                      <td className="font-medium">{row.year}</td>
                      <td>{formatCurrency(row.openingValue)}</td>
                      <td className="text-warning">
                        {formatCurrency(row.depreciation)}
                      </td>
                      <td>{formatCurrency(row.accumulatedDepreciation)}</td>
                      <td className="font-medium">
                        {formatCurrency(row.closingValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Financial Summary */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Financial Summary</h2>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Purchase Cost</span>
                <span className="font-medium">
                  {formatCurrency(asset.purchase_cost || asset.purchaseCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Residual Value</span>
                <span className="font-medium">
                  {formatCurrency(asset.residualValue || asset.residual_value)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Useful Life</span>
                <span className="font-medium">
                  {asset.usefulLife || asset.useful_life} years
                </span>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Accumulated Depreciation
                  </span>
                  <span className="font-medium text-warning">
                    {formatCurrency(accumulatedDepreciation)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Net Book Value</span>
                <span className="text-xl font-bold text-primary">
                  {formatCurrency(netBookValue)}
                </span>
              </div>
            </div>
          </div>

          {/* Depreciation Info */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Depreciation Info</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Method</p>
                <p className="font-medium capitalize">
                  {(
                    asset.depreciationMethod || asset.depreciation_method
                  )?.replace("_", " ")}
                </p>
              </div>
              {(asset.depreciationMethod === "reducing_balance" ||
                asset.depreciation_method === "reducing_balance") && (
                <div>
                  <p className="text-sm text-muted-foreground">Rate</p>
                  <p className="font-medium">
                    {asset.depreciationRate || asset.depreciation_rate}%
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">
                  Annual Depreciation
                </p>
                <p className="font-medium">
                  {formatCurrency(annualDepreciation)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Monthly Depreciation
                </p>
                <p className="font-medium">
                  {formatCurrency(monthlyDepreciation)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Years Depreciated
                </p>
                <p className="font-medium">
                  {yearsDepreciated} of {asset.usefulLife || asset.useful_life}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Asset</DialogTitle>
            <DialogDescription>
              Update the details for {asset.name}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Asset Name</Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Category</Label>
                <Select
                  value={editForm.categoryId}
                  onValueChange={(v) =>
                    setEditForm({ ...editForm, categoryId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Department</Label>
                <Select
                  value={editForm.departmentId}
                  onValueChange={(v) =>
                    setEditForm({ ...editForm, departmentId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Location</Label>
                <Select
                  value={editForm.locationId}
                  onValueChange={(v) =>
                    setEditForm({ ...editForm, locationId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Custodian</Label>
                <Select
                  value={editForm.custodianId}
                  onValueChange={(v) =>
                    setEditForm({ ...editForm, custodianId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {custodians.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-serial">Serial Number</Label>
                <Input
                  id="edit-serial"
                  value={editForm.serialNumber}
                  onChange={(e) =>
                    setEditForm({ ...editForm, serialNumber: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-life">Useful Life (years)</Label>
                <Input
                  id="edit-life"
                  type="number"
                  value={editForm.usefulLife}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      usefulLife: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-residual">Residual Value</Label>
              <Input
                id="edit-residual"
                type="number"
                value={editForm.residualValue}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    residualValue: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={updateAssetMutation.isPending}
            >
              {updateAssetMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dispose Modal */}
      <Dialog open={disposeOpen} onOpenChange={setDisposeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Dispose Asset
            </DialogTitle>
            <DialogDescription>
              This action will mark <strong>{asset.name}</strong> as disposed.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Disposal Method</Label>
              <Select value={disposeMethod} onValueChange={setDisposeMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="written_off">Written Off</SelectItem>
                  <SelectItem value="sold">Sold</SelectItem>
                  <SelectItem value="donated">Donated</SelectItem>
                  <SelectItem value="scrapped">Scrapped</SelectItem>
                  <SelectItem value="transferred">Transferred</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dispose-reason">Reason for Disposal *</Label>
              <Textarea
                id="dispose-reason"
                placeholder="Provide a reason for disposing this asset..."
                value={disposeReason}
                onChange={(e) => setDisposeReason(e.target.value)}
                rows={3}
              />
            </div>
            <div className="rounded-lg bg-destructive/10 p-3 text-sm">
              <p className="font-medium text-destructive">
                Current Net Book Value
              </p>
              <p className="text-lg font-bold text-destructive">
                {formatCurrency(netBookValue)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisposeOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDispose}
              disabled={disposeAssetMutation.isPending}
            >
              {disposeAssetMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm Disposal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
