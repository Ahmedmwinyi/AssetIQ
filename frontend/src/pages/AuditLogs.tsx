/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from "react";
import {
  downloadPDFFromHTML,
  getOrgHeaderWithLogo,
  WATERMARK_STYLES,
} from "@/lib/pdfDownload";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Filter, Calendar } from "lucide-react";
import { AuditLog } from "@/types";
import { toast } from "sonner";
import { format } from "date-fns";
import { useAuditLogs } from "@/hooks/useApiQuery";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Helper function to transform raw audit log data
const transformAuditLog = (rawLog: any): AuditLog => {
  return {
    id: rawLog.id,
    action: rawLog.action || "UNKNOWN",
    entityType: rawLog.entityType || rawLog.entity_type || "Unknown",
    entityId: rawLog.entityId || rawLog.entity_id,
    userId: rawLog.userId || rawLog.user_id,
    userName: rawLog.userName || rawLog.user_name || "System",
    details: rawLog.details || "",
    ipAddress: rawLog.ipAddress || rawLog.ip_address,
    timestamp:
      rawLog.timestamp || rawLog.created_at || new Date().toISOString(),
  };
};

export default function AuditLogs() {
  const { data: rawAuditLogs = [], isLoading } = useAuditLogs();
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Transform audit logs to ensure consistent format
  const auditLogs = useMemo(() => {
    if (!rawAuditLogs || !rawAuditLogs.length) return [];
    return rawAuditLogs.map(transformAuditLog);
  }, [rawAuditLogs]);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner size="lg" variant="dots" text="Loading audit logs..." />
      </div>
    );
  }

  const filteredLogs = auditLogs.filter((log) => {
    if (!log) return false;

    if (actionFilter !== "all" && log.action !== actionFilter) return false;
    if (entityFilter !== "all" && log.entityType !== entityFilter) return false;

    if (dateFrom) {
      const logDate = new Date(log.timestamp).toISOString().split("T")[0];
      if (logDate < dateFrom) return false;
    }
    if (dateTo) {
      const logDate = new Date(log.timestamp).toISOString().split("T")[0];
      if (logDate > dateTo) return false;
    }
    return true;
  });

  const getActionBadgeColor = (action: string) => {
    const actionUpper = action?.toUpperCase() || "";
    switch (actionUpper) {
      case "CREATE":
        return "bg-success/10 text-success";
      case "UPDATE":
        return "bg-info/10 text-info";
      case "DELETE":
      case "DISPOSE":
        return "bg-destructive/10 text-destructive";
      case "LOGIN":
        return "bg-primary/10 text-primary";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const columns = [
    {
      key: "timestamp",
      header: "Timestamp",
      sortable: true,
      render: (log: AuditLog) => {
        const date = new Date(log.timestamp);
        return (
          <div className="whitespace-nowrap">
            <p className="font-medium">
              {isNaN(date.getTime())
                ? "Invalid Date"
                : date.toLocaleDateString()}
            </p>
            <p className="text-xs text-muted-foreground">
              {isNaN(date.getTime()) ? "—" : date.toLocaleTimeString()}
            </p>
          </div>
        );
      },
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      render: (log: AuditLog) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getActionBadgeColor(log.action)}`}
        >
          {log.action || "UNKNOWN"}
        </span>
      ),
    },
    {
      key: "entityType",
      header: "Entity Type",
      sortable: true,
      render: (log: AuditLog) => log.entityType || "—",
    },
    {
      key: "userName",
      header: "User",
      sortable: true,
      render: (log: AuditLog) => log.userName || "System",
    },
    {
      key: "details",
      header: "Details",
      render: (log: AuditLog) => (
        <p className="max-w-md truncate" title={log.details}>
          {log.details || "—"}
        </p>
      ),
    },
  ];

  const uniqueActions = [
    ...new Set(auditLogs.map((l) => l.action).filter(Boolean)),
  ];
  const uniqueEntities = [
    ...new Set(auditLogs.map((l) => l.entityType).filter(Boolean)),
  ];

  const handleExport = (exportFormat: "csv" | "pdf") => {
    if (filteredLogs.length === 0) {
      toast.warning("No data to export");
      return;
    }

    if (exportFormat === "csv") {
      const headers = ["Timestamp", "Action", "Entity Type", "User", "Details"];
      const rows = filteredLogs.map((log) => [
        log.timestamp ? new Date(log.timestamp).toLocaleString() : "",
        log.action || "",
        log.entityType || "",
        log.userName || "",
        log.details || "",
      ]);
      const csv = [headers, ...rows]
        .map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");
      const blob = new Blob(["\ufeff" + csv], {
        type: "text/csv;charset=utf-8;",
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Audit_Logs_${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Audit logs exported as CSV");
    } else {
      const createCount = filteredLogs.filter(
        (l) => l.action?.toUpperCase() === "CREATE",
      ).length;
      const updateCount = filteredLogs.filter(
        (l) => l.action?.toUpperCase() === "UPDATE",
      ).length;
      const deleteCount = filteredLogs.filter(
        (l) =>
          l.action?.toUpperCase() === "DELETE" ||
          l.action?.toUpperCase() === "DISPOSE",
      ).length;

      const htmlContent = `<!DOCTYPE html><html><head><title>Audit Logs</title>
        <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',-apple-system,sans-serif;padding:30px 40px;color:#1a1a2e;font-size:11px}
        .org-header{text-align:center;margin-bottom:10px;padding-bottom:15px;border-bottom:3px solid #0d9488}
        .org-name{font-size:20px;font-weight:700;color:#0d9488;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px}
        .org-address{font-size:11px;color:#444;line-height:1.6}
        .report-title{text-align:center;margin:15px 0}.report-title h1{font-size:18px;color:#1a1a2e;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #e0e0e0;display:inline-block;padding-bottom:4px}
        .report-title .meta{font-size:10px;color:#666;margin-top:4px}
        .summary{display:flex;gap:12px;margin:15px 0;flex-wrap:wrap}
        .summary-card{flex:1;min-width:100px;background:#f0fdfa;border:1px solid #99f6e4;border-left:4px solid #0d9488;border-radius:6px;padding:10px 14px}
        .summary-card.success{background:#f0fdf4;border-color:#bbf7d0;border-left-color:#22c55e}
        .summary-card.info{background:#eff6ff;border-color:#bfdbfe;border-left-color:#3b82f6}
        .summary-card.danger{background:#fef2f2;border-color:#fecaca;border-left-color:#ef4444}
        .summary-card .label{font-size:9px;color:#666;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px}
        .summary-card .value{font-size:16px;font-weight:700;color:#1a1a2e}
        table{width:100%;border-collapse:collapse;margin-top:15px;font-size:10px}
        th{background:#0d9488;color:white;padding:8px 6px;text-align:left;font-weight:600;font-size:9px;text-transform:uppercase}
        th:first-child{border-radius:4px 0 0 0}th:last-child{border-radius:0 4px 0 0}
        td{padding:7px 6px;border-bottom:1px solid #e5e7eb}tr:nth-child(even){background:#f8fafc}
        .footer{margin-top:30px;text-align:center;font-size:9px;color:#888;padding-top:15px;border-top:2px solid #0d9488}
        .footer .confidential{font-weight:600;color:#0d9488;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
        ${WATERMARK_STYLES}
        @media print{body{padding:15px 20px}}@page{margin:15mm}</style></head><body>
        ${getOrgHeaderWithLogo()}
        <div class="report-title"><h1>Audit Logs Report</h1><div class="meta">Generated: ${format(new Date(), "PPpp")}</div></div>
        <div class="summary">
          <div class="summary-card"><div class="label">Total Events</div><div class="value">${filteredLogs.length}</div></div>
          <div class="summary-card success"><div class="label">Created</div><div class="value">${createCount}</div></div>
          <div class="summary-card info"><div class="label">Updated</div><div class="value">${updateCount}</div></div>
          <div class="summary-card danger"><div class="label">Deleted/Disposed</div><div class="value">${deleteCount}</div></div>
        </div>
        <table><thead><tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>User</th><th>Details</th></tr></thead><tbody>
        ${filteredLogs
          .map((l) => {
            const timestamp = l.timestamp
              ? new Date(l.timestamp).toLocaleString()
              : "";
            return `<tr><td style="white-space:nowrap">${timestamp}</td><td>${l.action || ""}</td><td>${l.entityType || ""}</td><td>${l.userName || ""}</td><td>${(l.details || "").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</td></tr>`;
          })
          .join("")}
        </tbody></table>
        <div class="footer"><div class="confidential">Confidential — For Official Use Only</div><p>Asset Management System</p><p>Total Records: ${filteredLogs.length}</p></div>
        </body></html>`;

      downloadPDFFromHTML(
        htmlContent,
        `Audit_Logs_${format(new Date(), "yyyy-MM-dd")}.pdf`,
      )
        .then(() => {
          toast.success("PDF downloaded successfully");
        })
        .catch(() => {
          toast.error("Failed to generate PDF");
        });
    }
  };

  // Summary stats
  const totalEvents = filteredLogs.length;
  const createEvents = filteredLogs.filter(
    (l) => l.action?.toUpperCase() === "CREATE",
  ).length;
  const updateEvents = filteredLogs.filter(
    (l) => l.action?.toUpperCase() === "UPDATE",
  ).length;
  const deleteEvents = filteredLogs.filter(
    (l) =>
      l.action?.toUpperCase() === "DELETE" ||
      l.action?.toUpperCase() === "DISPOSE",
  ).length;

  if (auditLogs.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="rounded-full bg-muted p-4 mb-4">
          <Filter className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold">No Audit Logs Found</h2>
        <p className="text-muted-foreground mt-2">
          System activities will appear here as they occur.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground">
            Track all system activities and changes
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport("csv")}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("pdf")}>
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filters:</span>
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            {uniqueActions.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Entity Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entities</SelectItem>
            {uniqueEntities.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 ml-auto">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Input
            type="date"
            className="w-40"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            className="w-40"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Events</p>
          <p className="text-2xl font-bold">{totalEvents}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Create Events</p>
          <p className="text-2xl font-bold text-success">{createEvents}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Update Events</p>
          <p className="text-2xl font-bold text-info">{updateEvents}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Delete/Dispose Events</p>
          <p className="text-2xl font-bold text-destructive">{deleteEvents}</p>
        </div>
      </div>

      <DataTable
        data={filteredLogs}
        columns={columns}
        searchKey="details"
        searchPlaceholder="Search logs..."
      />
    </div>
  );
}
