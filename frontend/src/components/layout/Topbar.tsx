import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  User,
  Package,
  FileText,
  Users,
  LayoutDashboard,
  TrendingDown,
  DollarSign,
  History,
  Settings as SettingsIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { useAssets, useUsers } from "@/hooks/useApiQuery";
import { apiClient, TOKEN_STORAGE_KEY } from "@/lib/apiClient";

interface SearchResult {
  type: "asset" | "page" | "user";
  label: string;
  description: string;
  path: string;
  icon: React.ReactNode;
}

const pageItems = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  { label: "Assets", path: "/assets", icon: <Package className="h-4 w-4" /> },
  {
    label: "Depreciation",
    path: "/depreciation",
    icon: <TrendingDown className="h-4 w-4" />,
  },
  {
    label: "Valuation",
    path: "/valuation",
    icon: <DollarSign className="h-4 w-4" />,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: <FileText className="h-4 w-4" />,
  },
  { label: "Users", path: "/users", icon: <Users className="h-4 w-4" /> },
  {
    label: "Audit Logs",
    path: "/audit-logs",
    icon: <History className="h-4 w-4" />,
  },
  {
    label: "Settings",
    path: "/settings",
    icon: <SettingsIcon className="h-4 w-4" />,
  },
  { label: "Profile", path: "/profile", icon: <User className="h-4 w-4" /> },
];

export function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const { data: assetsData = [] } = useAssets();
  const { data: usersData = [] } = useUsers();

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const getSearchResults = (): SearchResult[] => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const results: SearchResult[] = [];

    // Search pages
    pageItems.forEach((p) => {
      if (p.label.toLowerCase().includes(q)) {
        results.push({
          type: "page",
          label: p.label,
          description: "Page",
          path: p.path,
          icon: p.icon,
        });
      }
    });

    // Search assets with safe property access
    if (assetsData && Array.isArray(assetsData)) {
      assetsData
        .filter((a) => {
          if (!a) return false;
          const name = (a.name || "").toLowerCase();
          const serialNumber = (a.serial_number || "").toLowerCase();
          const category = (a.category_id || "").toLowerCase();

          return (
            name.includes(q) || serialNumber.includes(q) || category.includes(q)
          );
        })
        .slice(0, 5)
        .forEach((a) => {
          results.push({
            type: "asset",
            label: a.name || "Unnamed Asset",
            description: `${a.category_id || "No Category"} • ${a.serial_number || ""}`,
            path: `/assets/${a.id}`,
            icon: <Package className="h-4 w-4" />,
          });
        });
    }

    // Search users with safe property access
    if (usersData && Array.isArray(usersData)) {
      usersData
        .filter((u) => {
          if (!u) return false;
          const name = (u.name || "").toLowerCase();
          const email = (u.email || "").toLowerCase();
          return name.includes(q) || email.includes(q);
        })
        .slice(0, 3)
        .forEach((u) => {
          results.push({
            type: "user",
            label: u.name || "Unknown User",
            description: u.email || "No email",
            path: "/users",
            icon: <User className="h-4 w-4" />,
          });
        });
    }

    return results.slice(0, 10);
  };

  const searchResults = getSearchResults();

  const handleSelect = (result: SearchResult) => {
    navigate(result.path);
    setSearchQuery("");
    setShowResults(false);
  };

  const handleLogout = async () => {
    // Clear token from localStorage
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem("asset_user");

    // Clear the default Authorization header for future requests
    delete apiClient.defaults.headers.common["Authorization"];

    // Call the auth context logout
    await logout();

    // Navigate to login page
    navigate("/login");
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleBadgeColor = (role: string) => {
    if (!role) return "bg-muted text-muted-foreground";
    switch (role) {
      case "admin":
        return "bg-destructive/10 text-destructive";
      case "asset_officer":
        return "bg-info/10 text-info";
      case "accountant":
        return "bg-success/10 text-success";
      case "hod":
        return "bg-warning/10 text-warning";
      case "auditor":
        return "bg-primary/10 text-primary";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Search */}
      <div className="relative w-full max-w-md" ref={searchRef}>
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search assets, reports, users..."
          className="pl-10"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => searchQuery.trim() && setShowResults(true)}
        />
        {showResults && searchQuery.trim() && (
          <div className="absolute top-full left-0 right-0 mt-1 rounded-md border border-border bg-popover shadow-lg z-50 max-h-80 overflow-y-auto">
            {searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <Search className="h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">
                  No results for "{searchQuery}"
                </p>
              </div>
            ) : (
              searchResults.map((result, idx) => (
                <button
                  key={`${result.type}-${idx}`}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-accent transition-colors cursor-pointer"
                  onClick={() => handleSelect(result)}
                >
                  <span className="text-muted-foreground">{result.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {result.label}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {result.description}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {result.type}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Right Side - User Menu Only */}
      <div className="flex items-center gap-4">
        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user ? getInitials(user.name) : "U"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {user?.name || "User"}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.email || "No email"}
                </p>
                <span
                  className={`mt-2 inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-medium capitalize ${getRoleBadgeColor(user?.role || "")}`}
                >
                  {user?.role ? user.role.replace("_", " ") : "Unknown"}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/profile")}>
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <SettingsIcon className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
