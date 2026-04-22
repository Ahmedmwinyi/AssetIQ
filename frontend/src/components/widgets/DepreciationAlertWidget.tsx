/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingDown, Eye } from "lucide-react";
import { calculateAssetDepreciation, formatCurrency } from "@/lib/depreciation";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAssets } from "@/hooks/useApiQuery";

interface DepreciationAlertAsset {
  id: string;
  name: string;
  category: string;
  purchaseCost: number;
  netBookValue: number;
  percentDepreciated: number;
  monthsRemaining: number;
}

export function DepreciationAlertWidget() {
  const navigate = useNavigate();
  const { data: assets = [] } = useAssets();

  const assetsNearingFullDepreciation: DepreciationAlertAsset[] = assets
    .map((asset) => {
      const { netBookValue, accumulatedDepreciation } =
        calculateAssetDepreciation(asset);
      const percentDepreciated =
        (accumulatedDepreciation / (asset.purchaseCost - asset.residualValue)) *
        100;
      const purchaseDate = new Date(asset.purchaseDate);
      const endDate = new Date(purchaseDate);
      endDate.setFullYear(endDate.getFullYear() + asset.usefulLife);
      const now = new Date();
      const monthsRemaining = Math.max(
        0,
        Math.round(
          (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30),
        ),
      );
      return {
        id: asset.id,
        name: asset.name,
        category: asset.category,
        purchaseCost: asset.purchaseCost,
        netBookValue,
        percentDepreciated: Math.min(100, percentDepreciated),
        monthsRemaining,
      };
    })
    .filter((asset) => asset.percentDepreciated >= 80)
    .sort((a, b) => b.percentDepreciated - a.percentDepreciated)
    .slice(0, 5);

  useEffect(() => {
    const criticalAssets = assetsNearingFullDepreciation.filter(
      (asset) => asset.percentDepreciated >= 95,
    );
    if (criticalAssets.length > 0) {
      setTimeout(() => {
        toast.warning(
          `${criticalAssets.length} asset${criticalAssets.length > 1 ? "s" : ""} reaching full depreciation!`,
          {
            description: criticalAssets.map((a) => a.name).join(", "),
            duration: 5000,
            action: { label: "View", onClick: () => navigate("/depreciation") },
          },
        );
      }, 1000);
    }
  }, [assets.length]);

  const getAlertLevel = (percent: number) => {
    if (percent >= 95)
      return {
        color: "bg-destructive text-destructive-foreground",
        label: "Critical",
      };
    if (percent >= 90)
      return { color: "bg-warning text-warning-foreground", label: "High" };
    return { color: "bg-info text-info-foreground", label: "Moderate" };
  };

  if (assetsNearingFullDepreciation.length === 0) {
    return (
      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-muted-foreground" />
            Depreciation Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No assets nearing full depreciation
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-warning" />
          Depreciation Alerts
        </CardTitle>
        <Badge
          variant="outline"
          className="bg-warning/10 text-warning border-warning/20"
        >
          {assetsNearingFullDepreciation.length} Assets
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {assetsNearingFullDepreciation.map((asset) => {
          const alertLevel = getAlertLevel(asset.percentDepreciated);
          return (
            <div
              key={asset.id}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">
                    {asset.name}
                  </span>
                  <Badge className={`text-xs ${alertLevel.color}`}>
                    {alertLevel.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span>{asset.category}</span>
                  <span>•</span>
                  <span>
                    {asset.percentDepreciated.toFixed(1)}% depreciated
                  </span>
                </div>
                <div className="mt-2">
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${asset.percentDepreciated >= 95 ? "bg-destructive" : asset.percentDepreciated >= 90 ? "bg-warning" : "bg-info"}`}
                      style={{
                        width: `${Math.min(100, asset.percentDepreciated)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="ml-4 text-right flex flex-col items-end gap-1">
                <span className="text-sm font-medium text-primary">
                  {formatCurrency(asset.netBookValue)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => navigate(`/assets/${asset.id}`)}
                >
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
              </div>
            </div>
          );
        })}
        <Button
          variant="outline"
          className="w-full mt-2"
          onClick={() => navigate("/depreciation")}
        >
          View All Depreciation Details
        </Button>
      </CardContent>
    </Card>
  );
}
