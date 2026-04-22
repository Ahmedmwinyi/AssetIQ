import { useAuth } from "@/contexts/AuthContext";
import { AdminDashboard }  from "@/components/dashboards/AdminDashboard";
import { AssetOfficerDashboard }  from "@/components/dashboards/AssetOfficerDashboard";
import { AccountantDashboard }  from "@/components/dashboards/AccountantDashboard";
import { HODDashboard }  from "@/components/dashboards/HODDashboard";
import { AuditorDashboard }  from "@/components/dashboards/AuditorDashboard";

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  const dashboardMap = {
    admin: AdminDashboard,
    asset_officer: AssetOfficerDashboard,
    accountant: AccountantDashboard,
    hod: HODDashboard,
    auditor: AuditorDashboard,
  };

  const DashboardComponent = dashboardMap[user.role] || AdminDashboard;

  return <DashboardComponent />;
}
