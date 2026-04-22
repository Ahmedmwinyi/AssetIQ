import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileText, Download, Calendar as CalendarIcon, Building2, TrendingDown, Package, AlertTriangle, Loader2, X, Filter } from 'lucide-react';
import { generateReportData, exportToExcel, exportToPDF, DateRange } from '@/lib/reportGenerator';
import { useCategories, useDepartments, useAssets, reportsApi } from '@/hooks/useApiQuery';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ReportsPageSkeleton } from '@/components/ui/skeletons';

interface Report {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Backend endpoint(s) used by this report. */
  backend?: { pdf?: boolean; csv?: boolean; perAsset?: boolean };
}

const reports: Report[] = [
  {
    id: 'asset-register',
    name: 'Asset Register Report',
    description: 'Complete list of all registered assets with their details, locations, and custodians.',
    icon: Package,
    backend: { pdf: true, csv: true },
  },
  {
    id: 'depreciation-schedule',
    name: 'Depreciation Schedule Report',
    description: 'Detailed depreciation schedule for a single asset using its configured method.',
    icon: TrendingDown,
    backend: { pdf: true, perAsset: true },
  },
  {
    id: 'asset-valuation',
    name: 'Asset Valuation Report',
    description: 'Current book values and accumulated depreciation for all institutional assets.',
    icon: FileText,
    backend: { pdf: true },
  },
  {
    id: 'department-assets',
    name: 'Department-wise Asset Report',
    description: 'Assets grouped by department with total values and depreciation summaries.',
    icon: Building2,
  },
  {
    id: 'fully-depreciated',
    name: 'Fully Depreciated Assets Report',
    description: 'List of assets that have reached their residual value and require attention.',
    icon: AlertTriangle,
  },
];

export default function Reports() {
  const { data: reportCategories = [] } = useCategories();
  const { data: reportDepartments = [] } = useDepartments();
  const { data: allAssets = [] } = useAssets();
  const [isLoading, setIsLoading] = useState(true);
  const [loadingReport, setLoadingReport] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined, to: undefined });
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scheduleAssetId, setScheduleAssetId] = useState<string>('');

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) return <ReportsPageSkeleton />;

  const handleGenerateReport = async (reportId: string) => {
    setLoadingReport(`${reportId}-generate`);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      const reportData = generateReportData(reportId, dateRange);

      let filteredRows = reportData.rows;
      if (categoryFilter !== 'all' || departmentFilter !== 'all' || statusFilter !== 'all') {
        filteredRows = reportData.rows.filter(row => {
          if (reportId === 'asset-register') {
            const catName = reportCategories.find(c => c.id === categoryFilter)?.name;
            const deptName = reportDepartments.find(d => d.id === departmentFilter)?.name;
            if (categoryFilter !== 'all' && row[2] !== catName) return false;
            if (departmentFilter !== 'all' && row[3] !== deptName) return false;
            if (statusFilter !== 'all' && row[8] !== statusFilter) return false;
          }
          return true;
        });
      }

      if (filteredRows.length === 0) {
        toast.warning(`No records found for ${reportData.title}`, {
          description: 'Try adjusting your filters',
        });
      } else {
        toast.success(`${reportData.title} generated successfully`, {
          description: `${filteredRows.length} records found${reportData.dateRange ? ` (${reportData.dateRange})` : ''}`,
        });
      }
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoadingReport(null);
    }
  };

  const handleExport = async (reportId: string, exportFormat: 'pdf' | 'excel') => {
    setLoadingReport(`${reportId}-${exportFormat}`);
    try {
      // Try backend report endpoints first
      if (reportId === 'asset-register') {
        if (exportFormat === 'pdf') {
          await reportsApi.downloadAssetRegisterPdf();
          toast.success('Asset register PDF downloaded');
          return;
        }
        if (exportFormat === 'excel') {
          await reportsApi.downloadAssetRegisterCsv();
          toast.success('Asset register CSV downloaded');
          return;
        }
      }

      if (reportId === 'asset-valuation' && exportFormat === 'pdf') {
        await reportsApi.downloadValuationReportPdf();
        toast.success('Valuation report downloaded');
        return;
      }

      if (reportId === 'depreciation-schedule' && exportFormat === 'pdf') {
        if (!scheduleAssetId) {
          toast.warning('Select an asset first', {
            description: 'Pick an asset from the dropdown to download its depreciation schedule.',
          });
          return;
        }
        await reportsApi.downloadDepreciationSchedulePdf(scheduleAssetId);
        toast.success('Depreciation schedule downloaded');
        return;
      }

      // Fallback: client-side generation
      const reportData = generateReportData(reportId, dateRange);
      if (reportData.rows.length === 0) {
        toast.warning('No data to export', { description: 'Generate a report with data first' });
        return;
      }
      if (exportFormat === 'pdf') {
        await exportToPDF(reportData);
        toast.success('PDF downloaded successfully');
      } else {
        exportToExcel(reportData);
        toast.success('Excel export completed', { description: `${reportData.title} downloaded as CSV` });
      }
    } catch (err) {
      console.error(err);
      toast.error(`Failed to export as ${exportFormat.toUpperCase()}`);
    } finally {
      setLoadingReport(null);
    }
  };

  const clearFilters = () => {
    setDateRange({ from: undefined, to: undefined });
    setCategoryFilter('all');
    setDepartmentFilter('all');
    setStatusFilter('all');
    setScheduleAssetId('');
    toast.info('All filters cleared');
  };

  const hasFilters = dateRange.from || dateRange.to || categoryFilter !== 'all' || departmentFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">Generate and export asset management reports</p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Filter className="h-4 w-4" />
            <span>Filters:</span>
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {reportCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {reportDepartments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="disposed">Disposed</SelectItem>
              <SelectItem value="fully_depreciated">Fully Depreciated</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground hover:text-foreground">
              <X className="mr-1 h-4 w-4" />Clear All
            </Button>
          )}

          {hasFilters && (
            <div className="ml-auto">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Filters Active</span>
            </div>
          )}
        </div>

        {/* Date Range */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarIcon className="h-4 w-4" />
            <span>Purchase Date:</span>
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-[160px] justify-start text-left font-normal", !dateRange.from && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />{dateRange.from ? format(dateRange.from, "PP") : "From date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.from} onSelect={(date) => setDateRange(p => ({ ...p, from: date }))} initialFocus className="pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-[160px] justify-start text-left font-normal", !dateRange.to && "text-muted-foreground")}>
                <CalendarIcon className="mr-2 h-4 w-4" />{dateRange.to ? format(dateRange.to, "PP") : "To date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.to} onSelect={(date) => setDateRange(p => ({ ...p, to: date }))} disabled={(date) => dateRange.from ? date < dateRange.from : false} initialFocus className="pointer-events-auto" />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {reports.map((report) => {
          const isGenerating = loadingReport === `${report.id}-generate`;
          const isPdfExporting = loadingReport === `${report.id}-pdf`;
          const isExcelExporting = loadingReport === `${report.id}-excel`;
          const isPerAsset = report.backend?.perAsset;
          return (
            <div key={report.id} className="rounded-xl border border-border bg-card p-6 transition-all hover:shadow-md hover:border-primary/20">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <report.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <h3 className="font-semibold">{report.name}</h3>
                  <p className="text-sm text-muted-foreground">{report.description}</p>
                  {report.backend && (
                    <p className="text-xs text-primary/80">Powered by backend report endpoint</p>
                  )}
                </div>
              </div>

              {isPerAsset && (
                <div className="mt-4">
                  <Select value={scheduleAssetId} onValueChange={setScheduleAssetId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select an asset…" />
                    </SelectTrigger>
                    <SelectContent>
                      {allAssets.map(a => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}{a.serialNumber ? ` — ${a.serialNumber}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => handleGenerateReport(report.id)} disabled={!!isGenerating}>
                  {isGenerating ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Generating...</> : 'Generate'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleExport(report.id, 'pdf')} disabled={!!isPdfExporting}>
                  {isPdfExporting ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Download className="mr-1 h-3 w-3" />}PDF
                </Button>
                {report.backend?.csv !== false && !isPerAsset && (
                  <Button variant="outline" size="sm" onClick={() => handleExport(report.id, 'excel')} disabled={!!isExcelExporting}>
                    {isExcelExporting ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Download className="mr-1 h-3 w-3" />}
                    {report.backend?.csv ? 'CSV' : 'Excel'}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
