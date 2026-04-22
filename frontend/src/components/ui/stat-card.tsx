import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  description?: string;
  className?: string;
  iconClassName?: string;
  borderColor?:
    | "primary"
    | "success"
    | "warning"
    | "info"
    | "destructive"
    | string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
  className,
  iconClassName,
  borderColor,
}: StatCardProps) {
  // Get border color classes
  const getBorderColorClass = () => {
    if (!borderColor) return "";

    const borderColorMap: Record<string, string> = {
      primary: "border-l-primary",
      success: "border-l-success",
      warning: "border-l-warning",
      info: "border-l-info",
      destructive: "border-l-destructive",
    };

    return borderColorMap[borderColor] || "";
  };

  return (
    <div
      className={cn(
        "stat-card animate-fade-in border-l-4",
        getBorderColorClass(),
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
          {trend && (
            <p
              className={cn(
                "flex items-center text-xs font-medium",
                trend.isPositive ? "text-success" : "text-destructive",
              )}
            >
              <span className="mr-1">{trend.isPositive ? "↑" : "↓"}</span>
              {Math.abs(trend.value)}% from last month
            </p>
          )}
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10",
            iconClassName,
          )}
        >
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
    </div>
  );
}
