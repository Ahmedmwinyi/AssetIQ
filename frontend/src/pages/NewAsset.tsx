/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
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
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, Loader2, AlertCircle } from "lucide-react";
import { DepreciationMethod } from "@/types";
import {
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
  useCreateAsset,
} from "@/hooks/useApiQuery";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Helper to format currency for display
const formatCurrencyInput = (value: string) => {
  if (!value) return "";
  const number = Number(value.replace(/,/g, ""));
  if (isNaN(number)) return value;
  return new Intl.NumberFormat("en-US").format(number);
};

export default function NewAsset() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const createAsset = useCreateAsset();

  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();
  const { data: departments = [], isLoading: departmentsLoading } =
    useDepartments();
  const { data: locations = [], isLoading: locationsLoading } = useLocations();
  const { data: custodians = [], isLoading: custodiansLoading } =
    useCustodians();

  // Form state using names for display
  const [formData, setFormData] = useState({
    name: "",
    categoryName: "",
    purchaseCost: "",
    purchaseDate: "",
    usefulLife: "",
    residualValue: "",
    depreciationMethod: "straight_line" as DepreciationMethod,
    depreciationRate: "20",
    departmentName: "",
    locationName: "",
    custodianName: "",
    serialNumber: "",
    description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Create lookup maps from names to IDs
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((cat) => {
      map.set(cat.name, cat.id);
    });
    return map;
  }, [categories]);

  const departmentMap = useMemo(() => {
    const map = new Map<string, string>();
    departments.forEach((dept) => {
      map.set(dept.name, dept.id);
    });
    return map;
  }, [departments]);

  const locationMap = useMemo(() => {
    const map = new Map<string, string>();
    locations.forEach((loc) => {
      const displayName = loc.building
        ? `${loc.name} - ${loc.building}`
        : loc.name;
      map.set(displayName, loc.id);
      map.set(loc.name, loc.id);
    });
    return map;
  }, [locations]);

  const custodianMap = useMemo(() => {
    const map = new Map<string, string>();
    custodians.forEach((cust) => {
      const displayName = `${cust.name} - ${cust.email}`;
      map.set(displayName, cust.id);
      map.set(cust.name, cust.id);
    });
    return map;
  }, [custodians]);

  // Get selected category object
  const selectedCategory = useMemo(() => {
    return categories.find((cat) => cat.name === formData.categoryName);
  }, [categories, formData.categoryName]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "Asset name is required";
    if (!formData.categoryName) newErrors.categoryName = "Category is required";
    if (
      !formData.purchaseCost ||
      Number(formData.purchaseCost.replace(/,/g, "")) <= 0
    ) {
      newErrors.purchaseCost = "Valid purchase cost is required";
    }
    if (!formData.purchaseDate)
      newErrors.purchaseDate = "Purchase date is required";
    if (!formData.usefulLife || Number(formData.usefulLife) <= 0) {
      newErrors.usefulLife = "Valid useful life is required";
    }
    if (
      !formData.residualValue ||
      Number(formData.residualValue.replace(/,/g, "")) < 0
    ) {
      newErrors.residualValue = "Valid residual value is required";
    }
    if (
      Number(formData.residualValue.replace(/,/g, "")) >=
      Number(formData.purchaseCost.replace(/,/g, ""))
    ) {
      newErrors.residualValue =
        "Residual value must be less than purchase cost";
    }
    if (!formData.departmentName)
      newErrors.departmentName = "Department is required";
    if (!formData.locationName) newErrors.locationName = "Location is required";
    if (!formData.custodianName)
      newErrors.custodianName = "Custodian is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCategoryChange = (categoryName: string) => {
    const category = categories.find((c) => c.name === categoryName);
    if (category) {
      setFormData({
        ...formData,
        categoryName,
        depreciationMethod: category.defaultDepreciationMethod,
        usefulLife: String(category.defaultUsefulLife),
        depreciationRate: category.defaultDepreciationRate
          ? String(category.defaultDepreciationRate)
          : "20",
      });
      if (errors.categoryName) {
        setErrors({ ...errors, categoryName: "" });
      }
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: "" });
    }
  };

  const handleCostChange = (field: string, value: string) => {
    const cleanValue = value.replace(/[^0-9.]/g, "");
    setFormData({ ...formData, [field]: cleanValue });
    if (errors[field]) {
      setErrors({ ...errors, [field]: "" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please check all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      // Map names to IDs
      const categoryId = categoryMap.get(formData.categoryName);
      const departmentId = departmentMap.get(formData.departmentName);
      const locationId = locationMap.get(formData.locationName);
      const custodianId = custodianMap.get(formData.custodianName);

      // Validate that we found all IDs
      if (!categoryId) {
        toast({
          title: "Error",
          description: `Category "${formData.categoryName}" not found. Please select from the list.`,
          variant: "destructive",
        });
        return;
      }
      if (!departmentId) {
        toast({
          title: "Error",
          description: `Department "${formData.departmentName}" not found. Please select from the list.`,
          variant: "destructive",
        });
        return;
      }
      if (!locationId) {
        toast({
          title: "Error",
          description: `Location "${formData.locationName}" not found. Please select from the list.`,
          variant: "destructive",
        });
        return;
      }
      if (!custodianId) {
        toast({
          title: "Error",
          description: `Custodian "${formData.custodianName}" not found. Please select from the list.`,
          variant: "destructive",
        });
        return;
      }

      // IMPORTANT: Use snake_case to match backend expectations
      const assetData = {
        name: formData.name,
        category_id: categoryId, // snake_case
        purchase_cost: Number(formData.purchaseCost.replace(/,/g, "")), // snake_case
        purchase_date: formData.purchaseDate, // snake_case
        useful_life: Number(formData.usefulLife), // snake_case
        residual_value: Number(formData.residualValue.replace(/,/g, "")), // snake_case
        depreciation_method: formData.depreciationMethod, // snake_case
        depreciation_rate:
          formData.depreciationMethod === "reducing_balance"
            ? Number(formData.depreciationRate)
            : undefined,
        department_id: departmentId, // snake_case
        location_id: locationId, // snake_case
        custodian_id: custodianId, // snake_case
        serial_number: formData.serialNumber || undefined, // snake_case
        description: formData.description || undefined,
      };

      console.log("Submitting asset data (snake_case):", assetData);
      await createAsset.mutateAsync(assetData);

      toast({
        title: "Success!",
        description: `${formData.name} has been successfully registered.`,
      });

      navigate("/assets");
    } catch (error: any) {
      console.error("Error creating asset:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.message ||
          "Failed to create asset. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isLoading =
    categoriesLoading ||
    departmentsLoading ||
    locationsLoading ||
    custodiansLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Get unique category names for dropdown
  const categoryNames = [...new Set(categories.map((c) => c.name))];
  const departmentNames = [...new Set(departments.map((d) => d.name))];
  const locationDisplayNames = [
    ...new Set(
      locations.map((l) => (l.building ? `${l.name} - ${l.building}` : l.name)),
    ),
  ];
  const custodianDisplayNames = [
    ...new Set(custodians.map((c) => `${c.name} - ${c.email}`)),
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/assets")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add New Asset</h1>
          <p className="text-muted-foreground">
            Register a new asset in the system
          </p>
        </div>
      </div>

      {/* Show warning if reference data is missing */}
      {(categories.length === 0 ||
        departments.length === 0 ||
        locations.length === 0 ||
        custodians.length === 0) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Missing reference data. Please ensure categories, departments,
            locations, and custodians are configured before adding assets.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Basic Information</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Asset Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="e.g., Dell Laptop XPS 15"
                className={errors.name ? "border-red-500" : ""}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                value={formData.serialNumber}
                onChange={(e) =>
                  handleInputChange("serialNumber", e.target.value)
                }
                placeholder="e.g., DELL-2025-001"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.categoryName}
                onValueChange={handleCategoryChange}
              >
                <SelectTrigger
                  className={errors.categoryName ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.categoryName && (
                <p className="text-sm text-red-500">{errors.categoryName}</p>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  handleInputChange("description", e.target.value)
                }
                placeholder="Enter asset description (e.g., High-performance laptop for development team)"
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Financial Information */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Financial Information</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="purchaseCost">Purchase Cost (TZS) *</Label>
              <Input
                id="purchaseCost"
                type="text"
                value={
                  formData.purchaseCost
                    ? formatCurrencyInput(formData.purchaseCost)
                    : ""
                }
                onChange={(e) =>
                  handleCostChange("purchaseCost", e.target.value)
                }
                placeholder="e.g., 2,500,000"
                className={errors.purchaseCost ? "border-red-500" : ""}
              />
              {errors.purchaseCost && (
                <p className="text-sm text-red-500">{errors.purchaseCost}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchaseDate">Purchase Date *</Label>
              <Input
                id="purchaseDate"
                type="date"
                value={formData.purchaseDate}
                onChange={(e) =>
                  handleInputChange("purchaseDate", e.target.value)
                }
                className={errors.purchaseDate ? "border-red-500" : ""}
              />
              {errors.purchaseDate && (
                <p className="text-sm text-red-500">{errors.purchaseDate}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="residualValue">Residual Value (TZS) *</Label>
              <Input
                id="residualValue"
                type="text"
                value={
                  formData.residualValue
                    ? formatCurrencyInput(formData.residualValue)
                    : ""
                }
                onChange={(e) =>
                  handleCostChange("residualValue", e.target.value)
                }
                placeholder="e.g., 250,000"
                className={errors.residualValue ? "border-red-500" : ""}
              />
              {errors.residualValue && (
                <p className="text-sm text-red-500">{errors.residualValue}</p>
              )}
            </div>
          </div>
        </div>

        {/* Depreciation Settings */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Depreciation Settings</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="depreciationMethod">Depreciation Method *</Label>
              <Select
                value={formData.depreciationMethod}
                onValueChange={(value: DepreciationMethod) =>
                  handleInputChange("depreciationMethod", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="straight_line">Straight Line</SelectItem>
                  <SelectItem value="reducing_balance">
                    Reducing Balance
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="usefulLife">Useful Life (Years) *</Label>
              <Input
                id="usefulLife"
                type="number"
                min="1"
                value={formData.usefulLife}
                onChange={(e) =>
                  handleInputChange("usefulLife", e.target.value)
                }
                placeholder="e.g., 5"
                className={errors.usefulLife ? "border-red-500" : ""}
              />
              {errors.usefulLife && (
                <p className="text-sm text-red-500">{errors.usefulLife}</p>
              )}
            </div>
            {formData.depreciationMethod === "reducing_balance" && (
              <div className="space-y-2">
                <Label htmlFor="depreciationRate">
                  Depreciation Rate (%) *
                </Label>
                <Input
                  id="depreciationRate"
                  type="number"
                  min="1"
                  max="100"
                  step="0.5"
                  value={formData.depreciationRate}
                  onChange={(e) =>
                    handleInputChange("depreciationRate", e.target.value)
                  }
                  placeholder="e.g., 20"
                />
                <p className="text-xs text-muted-foreground">
                  Typical rate: 20-40%
                </p>
              </div>
            )}
          </div>

          {/* Preview depreciation info if category is selected */}
          {selectedCategory && (
            <div className="mt-4 p-3 bg-muted/30 rounded-lg">
              <p className="text-sm text-muted-foreground">
                <strong>Category Preset:</strong> {selectedCategory.name} |
                Method:{" "}
                {selectedCategory.defaultDepreciationMethod === "straight_line"
                  ? "Straight Line"
                  : "Reducing Balance"}{" "}
                | Life: {selectedCategory.defaultUsefulLife} years
                {selectedCategory.defaultDepreciationRate &&
                  ` | Rate: ${selectedCategory.defaultDepreciationRate}%`}
              </p>
            </div>
          )}
        </div>

        {/* Assignment */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Assignment</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="department">Department *</Label>
              <Select
                value={formData.departmentName}
                onValueChange={(value) =>
                  handleInputChange("departmentName", value)
                }
              >
                <SelectTrigger
                  className={errors.departmentName ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departmentNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.departmentName && (
                <p className="text-sm text-red-500">{errors.departmentName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location *</Label>
              <Select
                value={formData.locationName}
                onValueChange={(value) =>
                  handleInputChange("locationName", value)
                }
              >
                <SelectTrigger
                  className={errors.locationName ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locationDisplayNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.locationName && (
                <p className="text-sm text-red-500">{errors.locationName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="custodian">Custodian *</Label>
              <Select
                value={formData.custodianName}
                onValueChange={(value) =>
                  handleInputChange("custodianName", value)
                }
              >
                <SelectTrigger
                  className={errors.custodianName ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select custodian" />
                </SelectTrigger>
                <SelectContent>
                  {custodianDisplayNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.custodianName && (
                <p className="text-sm text-red-500">{errors.custodianName}</p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/assets")}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={createAsset.isPending}>
            {createAsset.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <Save className="mr-2 h-4 w-4" />
            Save Asset
          </Button>
        </div>
      </form>
    </div>
  );
}
