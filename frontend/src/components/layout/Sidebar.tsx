import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  TrendingDown,
  DollarSign,
  FileText,
  Users,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  Building2,
  LogOut,
} from "lucide-react";

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "asset_officer", "accountant", "hod", "auditor"],
  },
  {
    label: "Assets",
    path: "/assets",
    icon: Package,
    roles: ["admin", "asset_officer", "accountant", "hod", "auditor"],
  },
  {
    label: "Depreciation",
    path: "/depreciation",
    icon: TrendingDown,
    roles: ["admin", "asset_officer", "accountant", "auditor"],
  },
  {
    label: "Valuation",
    path: "/valuation",
    icon: DollarSign,
    roles: ["admin", "accountant", "auditor"],
  },
  {
    label: "Reports",
    path: "/reports",
    icon: FileText,
    roles: ["admin", "asset_officer", "accountant", "hod", "auditor"],
  },
  { label: "Users", path: "/users", icon: Users, roles: ["admin"] },
  {
    label: "Audit Logs",
    path: "/audit-logs",
    icon: History,
    roles: ["admin", "auditor"],
  },
  { label: "Settings", path: "/settings", icon: Settings, roles: ["admin"] },
];

export function Sidebar({ isCollapsed, setIsCollapsed }: SidebarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user?.role || ""),
  );

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out",
        isCollapsed ? "w-16" : "w-64",
      )}
    >
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <Building2 className="h-8 w-8 text-sidebar-primary" />
              <span className="text-lg font-semibold">
                Asset<span className="text-sidebar-primary">IQ</span>
              </span>
            </div>
          )}
          {isCollapsed && (
            <Building2 className="mx-auto h-8 w-8 text-sidebar-primary" />
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredNavItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== "/dashboard" &&
                location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <item.icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    isActive && "text-sidebar-primary-foreground",
                  )}
                />
                {!isCollapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* User Info */}
        <div className="border-t border-sidebar-border p-4">
          {!isCollapsed && user && (
            <div className="mb-3">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/60 capitalize">
                {user.role.replace("_", " ")}
              </p>
            </div>
          )}
          <button
            onClick={logout}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive",
              isCollapsed && "justify-center",
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-foreground shadow-md transition-colors hover:bg-sidebar-accent"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
