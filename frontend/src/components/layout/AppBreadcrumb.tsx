import { useLocation, Link } from "react-router-dom";
import { Home } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

// Route configuration with labels and icons
const routeConfig: Record<string, { label: string; parent?: string }> = {
  dashboard: { label: "Dashboard" },
  assets: { label: "Assets" },
  new: { label: "New Asset", parent: "assets" },
  depreciation: { label: "Depreciation" },
  valuation: { label: "Valuation" },
  reports: { label: "Reports" },
  users: { label: "Users" },
  "audit-logs": { label: "Audit Logs" },
  settings: { label: "Settings" },
  profile: { label: "Profile" },
  notifications: { label: "Notifications" },
};

interface BreadcrumbItemData {
  label: string;
  href: string;
  isCurrentPage: boolean;
}

export function AppBreadcrumb() {
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);

  // Generate breadcrumb items from path
  const breadcrumbItems: BreadcrumbItemData[] = [];
  let currentPath = "";

  pathSegments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLast = index === pathSegments.length - 1;

    // Check if segment is a dynamic ID (e.g., asset ID)
    const isId = /^[a-zA-Z0-9-]+$/.test(segment) && !routeConfig[segment];

    if (isId && pathSegments[index - 1] === "assets") {
      // This is an asset detail page
      breadcrumbItems.push({
        label: "Asset Details",
        href: currentPath,
        isCurrentPage: isLast,
      });
    } else if (routeConfig[segment]) {
      breadcrumbItems.push({
        label: routeConfig[segment].label,
        href: currentPath,
        isCurrentPage: isLast,
      });
    }
  });

  // Don't show breadcrumbs on dashboard (it's the home)
  if (pathSegments.length === 1 && pathSegments[0] === "dashboard") {
    return null;
  }

  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        {/* Home/Dashboard link */}
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link
              to="/dashboard"
              className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Home className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Home</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {breadcrumbItems.map((item, index) => (
          <BreadcrumbItem key={item.href}>
            <BreadcrumbSeparator />
            {item.isCurrentPage ? (
              <BreadcrumbPage className="max-w-[200px] truncate">
                {item.label}
              </BreadcrumbPage>
            ) : (
              <BreadcrumbLink asChild>
                <Link
                  to={item.href}
                  className="max-w-[200px] truncate hover:text-foreground transition-colors"
                >
                  {item.label}
                </Link>
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
