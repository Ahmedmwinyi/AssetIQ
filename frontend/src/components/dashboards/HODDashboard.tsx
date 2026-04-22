/* eslint-disable react-hooks/preserve-manual-memoization */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { useAuth } from "@/contexts/AuthContext";
import {
  calculateTotalNetBookValue,
  formatCurrency,
  formatCurrencyCompact,
  calculateAssetDepreciation,
} from "@/lib/depreciation";
import { Package, DollarSign, Building2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useAssets,
  useDepartments,
  useCategories,
  useLocations,
  useCustodians,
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

// Helper function to get department ID from name
const getDepartmentId = (departmentName: string, departments: any[]) => {
  if (!departments || !departments.length) return null;
  const department = departments.find((d) => d.name === departmentName);
  return department?.id || null;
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
    departmentName: getDepartmentName(rawAsset.department_id, departments),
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

export function HODDashboard() {
  // ✅ ALL hooks must be called unconditionally at the top level
  const { user } = useAuth();
  const { data: rawAssets = [], isLoading: assetsLoading } = useAssets();
  const { data: departments = [] } = useDepartments();
  const { data: categories = [] } = useCategories();
  const { data: locations = [] } = useLocations();
  const { data: custodians = [] } = useCustodians();

  // ✅ Transform assets - called unconditionally
  const allAssets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments, locations, custodians),
    );
  }, [rawAssets, categories, departments, locations, custodians]);

  // ✅ Get the user's department ID (for more accurate filtering)
  const userDepartmentId = useMemo(() => {
    // If user has department name, find its ID
    if (user?.department) {
      const dept = departments.find((d) => d.name === user.department);
      return dept?.id;
    }
    // If user has department ID directly
    if (user?.departmentId) {
      return user.departmentId;
    }
    return null;
  }, [departments, user?.department, user?.departmentId]);

  // ✅ Get the user's department name
  const userDepartmentName = useMemo(() => {
    if (user?.department) return user.department;
    if (userDepartmentId) {
      const dept = departments.find((d) => d.id === userDepartmentId);
      return dept?.name;
    }
    return null;
  }, [departments, user?.department, userDepartmentId]);

  // ✅ Filter assets by user's department (using department_id for accuracy)
  const departmentAssets = useMemo(() => {
    // If no user department info, return empty array (HOD without department shouldn't see anything)
    if (!userDepartmentId && !userDepartmentName) {
      console.log("No department assigned to this HOD user");
      return [];
    }

    // Filter by department_id (more reliable than name)
    if (userDepartmentId) {
      return allAssets.filter((a) => a.department_id === userDepartmentId);
    }

    // Fallback to filtering by department name
    if (userDepartmentName) {
      return allAssets.filter((a) => a.department === userDepartmentName);
    }

    return [];
  }, [allAssets, userDepartmentId, userDepartmentName]);

  // ✅ Find department info for display
  const department = useMemo(() => {
    if (userDepartmentId) {
      return departments.find((d) => d.id === userDepartmentId);
    }
    if (userDepartmentName) {
      return departments.find((d) => d.name === userDepartmentName);
    }
    return null;
  }, [departments, userDepartmentId, userDepartmentName]);

  // ✅ Calculate stats
  const totalAssets = departmentAssets.length;
  const totalValue = departmentAssets.reduce(
    (sum, a) => sum + (a.purchaseCost || 0),
    0,
  );
  const netBookValue = calculateTotalNetBookValue(departmentAssets);

  // ✅ Assets with depreciation calculation
  const assetsWithDepreciation = useMemo(() => {
    return departmentAssets.map((asset) => {
      const { netBookValue: nbv, accumulatedDepreciation } =
        calculateAssetDepreciation(asset);
      return { ...asset, netBookValue: nbv, accumulatedDepreciation };
    });
  }, [departmentAssets]);

  // ✅ Loading check AFTER all hooks
  if (assetsLoading) {
    return <DashboardSkeleton />;
  }

  // If user has no department assigned
  if (!userDepartmentId && !userDepartmentName) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Department Dashboard
          </h1>
          <p className="text-muted-foreground">
            Asset overview for your department
          </p>
        </div>
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-6 text-center">
          <p className="text-warning">
            No department has been assigned to your account. Please contact the
            system administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Department Dashboard
        </h1>
        <p className="text-muted-foreground">
          Asset overview for{" "}
          {department?.name || userDepartmentName || "your department"}{" "}
          (Read-only)
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Department Assets"
          value={totalAssets}
          icon={Package}
          borderColor="primary"
        />
        <StatCard
          title="Original Value"
          value={formatCurrencyCompact(totalValue)}
          icon={DollarSign}
          borderColor="info"
          iconClassName="bg-info/10"
        />
        <StatCard
          title="Current Book Value"
          value={formatCurrencyCompact(netBookValue)}
          icon={Building2}
          borderColor="success"
          iconClassName="bg-success/10"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold">Department Assets</h3>
        {assetsWithDepreciation.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Asset Name</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Custodian</th>
                  <th>Original Cost</th>
                  <th>Current Value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assetsWithDepreciation.map((asset) => (
                  <tr key={asset.id}>
                    <td className="font-medium">{asset.name}</td>
                    <td className="text-muted-foreground">
                      {asset.category || "Unknown"}
                    </td>
                    <td className="text-muted-foreground">
                      {asset.location || "Unknown"}
                    </td>
                    <td className="text-muted-foreground">
                      {asset.custodian || "Unknown"}
                    </td>
                    <td className="text-muted-foreground">
                      {formatCurrency(asset.purchaseCost)}
                    </td>
                    <td className="font-medium text-primary">
                      {formatCurrency(asset.netBookValue)}
                    </td>
                    <td>
                      <StatusBadge status={asset.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No assets found for{" "}
            {department?.name || userDepartmentName || "your department"}.
          </div>
        )}
      </div>

      <div className="rounded-lg border border-info/20 bg-info/5 p-4">
        <p className="text-sm text-info">
          <strong>Note:</strong> This is a read-only view. Contact the Asset
          Management department for any asset-related requests.
        </p>
      </div>
    </div>
  );
}
