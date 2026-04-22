import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { AppBreadcrumb } from "./AppBreadcrumb";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function MainLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner size="lg" variant="dots" text="Loading..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />
      <div
        className={cn(
          "transition-all duration-300",
          isSidebarCollapsed ? "pl-16" : "pl-64",
        )}
      >
        <Topbar />
        <main className="min-h-[calc(100vh-4rem)] p-6">
          <AppBreadcrumb />
          <Outlet />
        </main>
        <footer className="border-t border-border bg-muted/30 px-6 py-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()}  AssetIQ. All rights
          reserved.
        </footer>
      </div>
    </div>
  );
}
