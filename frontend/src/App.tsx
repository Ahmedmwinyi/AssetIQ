import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/AuthContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "@/pages/Login";
import ForgotPassword from "./pages/ForgotPasword";
import Dashboard from "./pages/Dashboard";
import { MainLayout } from "./components/layout/MainLayout";
import Profile from "./pages/Profile";
import Assets from "./pages/Assets";
import Depreciation from "./pages/Depreciation";
import Valuation from "./pages/Valuation";
import Reports from "./pages/Reports";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Users from "./pages/Users";
import NewAsset from "./pages/NewAsset";
import AssetDetail from "./pages/AssetDetail";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import Notifications from "./pages/Notifications";

function App() {
  const queryClient = new QueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              <Route element={<MainLayout />}>
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/assets"
                  element={
                    <ProtectedRoute>
                      <Assets />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assets/new"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "asset_officer"]}>
                      <NewAsset />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assets/:id"
                  element={
                    <ProtectedRoute>
                      <AssetDetail />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/depreciation"
                  element={
                    <ProtectedRoute
                      allowedRoles={[
                        "admin",
                        "asset_officer",
                        "accountant",
                        "auditor",
                      ]}
                    >
                      <Depreciation />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/valuation"
                  element={
                    <ProtectedRoute
                      allowedRoles={["admin", "accountant", "auditor"]}
                    >
                      <Valuation />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute>
                      <Reports />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                      <Users />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "auditor"]}>
                      <AuditLogs />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                      <Settings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
