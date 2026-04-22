import { cn } from "@/lib/utils";
import { AssetStatus } from "@/types";

interface StatusBadgeProps {
  status: AssetStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const getStatusStyles = (status: AssetStatus) => {
    switch (status) {
      case "active":
        return "badge-active";
      case "disposed":
        return "badge-disposed";
      case "fully_depreciated":
        return "badge-depreciated";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusLabel = (status: AssetStatus) => {
    switch (status) {
      case "active":
        return "Active";
      case "disposed":
        return "Disposed";
      case "fully_depreciated":
        return "Fully Depreciated";
      default:
        return status;
    }
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        getStatusStyles(status),
        className,
      )}
    >
      {getStatusLabel(status)}
    </span>
  );
}
