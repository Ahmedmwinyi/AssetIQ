import { useMemo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { formatCurrency } from "@/lib/depreciation";
import { Package, MapPin, ArrowRightLeft, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useAssets,
  useLocations,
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
    createdAt: rawAsset.created_at,
    updatedAt: rawAsset.updated_at,
  };
};

// Transform location from snake_case to camelCase
const transformLocation = (rawLocation: any): any => {
  return {
    id: rawLocation.id,
    name: rawLocation.name || "Unknown Location",
    building: rawLocation.building,
    floor: rawLocation.floor,
    createdAt: rawLocation.created_at,
    updatedAt: rawLocation.updated_at,
  };
};

export function AssetOfficerDashboard() {
  // ✅ ALL hooks must be called unconditionally at the top level
  const { data: rawAssets = [], isLoading: assetsLoading } = useAssets();
  const { data: rawLocations = [], isLoading: locationsLoading } =
    useLocations();
  const { data: categories = [] } = useCategories();
  const { data: departments = [] } = useDepartments();

  // ✅ Transform assets - called unconditionally
  const assets = useMemo(() => {
    if (!rawAssets.length) return [];
    return rawAssets.map((rawAsset: any) =>
      transformAsset(rawAsset, categories, departments),
    );
  }, [rawAssets, categories, departments]);

  // ✅ Transform locations - called unconditionally
  const locations = useMemo(() => {
    if (!rawLocations.length) return [];
    return rawLocations.map(transformLocation);
  }, [rawLocations]);

  // ✅ Recent assets - called unconditionally
  const recentAssets = useMemo(() => {
    return [...assets]
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 5);
  }, [assets]);

  // ✅ Assets by location - called unconditionally
  const assetsByLocation = useMemo(() => {
    return locations
      .map((loc) => ({
        location: loc.name,
        count: assets.filter((a) => a.locationId === loc.id).length,
      }))
      .filter((l) => l.count > 0);
  }, [assets, locations]);

  // ✅ Calculate total assets
  const totalAssets = assets.length;
  const totalLocations = locations.length;

  // ✅ Loading check AFTER all hooks
  if (assetsLoading || locationsLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Asset Officer Dashboard
        </h1>
        <p className="text-muted-foreground">
          Manage assets, locations, and track movements
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Assets"
          value={totalAssets}
          icon={Package}
          borderColor="primary"
          trend={{ value: 5, isPositive: true }}
        />
        <StatCard
          title="Locations"
          value={totalLocations}
          icon={MapPin}
          borderColor="info"
          iconClassName="bg-info/10"
        />
        <StatCard
          title="Recent Movements"
          value={0}
          icon={ArrowRightLeft}
          borderColor="warning"
          iconClassName="bg-warning/10"
        />
        <StatCard
          title="Pending Actions"
          value={0}
          icon={Clock}
          borderColor="destructive"
          iconClassName="bg-destructive/10"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Recently Added Assets</h3>
          <div className="space-y-4">
            {recentAssets.length > 0 ? (
              recentAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{asset.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {asset.category || "Unknown Category"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {formatCurrency(asset.purchaseCost)}
                    </p>
                    <StatusBadge status={asset.status} />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No assets found. Add assets to see them here.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Assets by Location</h3>
          <div className="space-y-3">
            {assetsByLocation.length > 0 ? (
              assetsByLocation.map((item) => (
                <div
                  key={item.location}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <span className="font-medium">{item.location}</span>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium">
                    {item.count} assets
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No locations found. Add locations to see asset distribution.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
