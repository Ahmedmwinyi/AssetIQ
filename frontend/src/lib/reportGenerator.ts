/* eslint-disable no-case-declarations */
import { mockAssets, mockCategories, mockDepartments, mockLocations, mockCustodians } from '@/data/mockData';
import { calculateAssetDepreciation, generateDepreciationSchedule, formatCurrency } from '@/lib/depreciation';
import { format, isWithinInterval, parseISO, startOfDay, endOfDay } from 'date-fns';
import { Asset } from '@/types';

export interface DateRange {
  from: Date | undefined;
  to: Date | undefined;
}

interface ReportData {
  title: string;
  generatedAt: string;
  dateRange?: string;
  headers: string[];
  rows: string[][];
}

// Get category/department/location/custodian names by ID
const getCategoryName = (id: string) => mockCategories.find(c => c.id === id)?.name || 'Unknown';
const getDepartmentName = (id: string) => mockDepartments.find(d => d.id === id)?.name || 'Unknown';
const getLocationName = (id: string) => mockLocations.find(l => l.id === id)?.name || 'Unknown';
const getCustodianName = (id: string) => mockCustodians.find(c => c.id === id)?.name || 'Unknown';

// Filter assets by date range
function filterAssetsByDateRange(assets: Asset[], dateRange?: DateRange): Asset[] {
  if (!dateRange?.from && !dateRange?.to) {
    return assets;
  }

  return assets.filter(asset => {
    const assetDate = parseISO(asset.purchaseDate);
    
    if (dateRange.from && dateRange.to) {
      return isWithinInterval(assetDate, {
        start: startOfDay(dateRange.from),
        end: endOfDay(dateRange.to),
      });
    }
    
    if (dateRange.from) {
      return assetDate >= startOfDay(dateRange.from);
    }
    
    if (dateRange.to) {
      return assetDate <= endOfDay(dateRange.to);
    }
    
    return true;
  });
}

// Format date range for display
function formatDateRange(dateRange?: DateRange): string | undefined {
  if (!dateRange?.from && !dateRange?.to) return undefined;
  
  if (dateRange.from && dateRange.to) {
    return `${format(dateRange.from, 'PP')} - ${format(dateRange.to, 'PP')}`;
  }
  
  if (dateRange.from) {
    return `From ${format(dateRange.from, 'PP')}`;
  }
  
  if (dateRange.to) {
    return `Until ${format(dateRange.to, 'PP')}`;
  }
  
  return undefined;
}

// Generate report data based on report type
export function generateReportData(reportId: string, dateRange?: DateRange): ReportData {
  const generatedAt = format(new Date(), 'PPpp');
  const filteredAssets = filterAssetsByDateRange(mockAssets, dateRange);
  const dateRangeStr = formatDateRange(dateRange);

  switch (reportId) {
    case 'asset-register':
      return {
        title: 'Asset Register Report',
        generatedAt,
        dateRange: dateRangeStr,
        headers: ['Asset ID', 'Name', 'Category', 'Department', 'Location', 'Custodian', 'Purchase Date', 'Cost', 'Status'],
        rows: filteredAssets.map(asset => [
          asset.id,
          asset.name,
          getCategoryName(asset.categoryId),
          getDepartmentName(asset.departmentId),
          getLocationName(asset.locationId),
          getCustodianName(asset.custodianId),
          format(new Date(asset.purchaseDate), 'PP'),
          formatCurrency(asset.purchaseCost),
          asset.status,
        ]),
      };

    case 'depreciation-schedule':
      const depreciationRows: string[][] = [];
      filteredAssets.forEach(asset => {
        const schedule = generateDepreciationSchedule(
          asset.purchaseCost,
          asset.residualValue,
          asset.usefulLife,
          asset.depreciationMethod,
          asset.depreciationRate,
          asset.purchaseDate
        );
        schedule.forEach(entry => {
          depreciationRows.push([
            asset.id,
            asset.name,
            asset.depreciationMethod === 'straight_line' ? 'Straight Line' : 'Reducing Balance',
            `Year ${entry.year}`,
            formatCurrency(entry.openingValue),
            formatCurrency(entry.depreciation),
            formatCurrency(entry.accumulatedDepreciation),
            formatCurrency(entry.closingValue),
          ]);
        });
      });
      return {
        title: 'Depreciation Schedule Report',
        generatedAt,
        dateRange: dateRangeStr,
        headers: ['Asset ID', 'Name', 'Method', 'Period', 'Opening Value', 'Depreciation', 'Accumulated', 'Closing Value'],
        rows: depreciationRows,
      };

    case 'asset-valuation':
      return {
        title: 'Asset Valuation Report',
        generatedAt,
        dateRange: dateRangeStr,
        headers: ['Asset ID', 'Name', 'Purchase Cost', 'Accumulated Depreciation', 'Net Book Value', 'Residual Value', '% Depreciated'],
        rows: filteredAssets.map(asset => {
          const { accumulatedDepreciation, netBookValue } = calculateAssetDepreciation(asset);
          const depreciableAmount = asset.purchaseCost - asset.residualValue;
          const percentDepreciated = depreciableAmount > 0 
            ? ((accumulatedDepreciation / depreciableAmount) * 100).toFixed(1)
            : '100.0';
          return [
            asset.id,
            asset.name,
            formatCurrency(asset.purchaseCost),
            formatCurrency(accumulatedDepreciation),
            formatCurrency(netBookValue),
            formatCurrency(asset.residualValue),
            `${percentDepreciated}%`,
          ];
        }),
      };

    case 'department-assets':
      const deptMap = new Map<string, { count: number; totalCost: number; totalNBV: number }>();
      filteredAssets.forEach(asset => {
        const { netBookValue } = calculateAssetDepreciation(asset);
        const existing = deptMap.get(asset.departmentId) || { count: 0, totalCost: 0, totalNBV: 0 };
        deptMap.set(asset.departmentId, {
          count: existing.count + 1,
          totalCost: existing.totalCost + asset.purchaseCost,
          totalNBV: existing.totalNBV + netBookValue,
        });
      });
      return {
        title: 'Department-wise Asset Report',
        generatedAt,
        dateRange: dateRangeStr,
        headers: ['Department', 'Total Assets', 'Total Purchase Cost', 'Total Net Book Value', 'Total Depreciation'],
        rows: Array.from(deptMap.entries()).map(([deptId, data]) => [
          getDepartmentName(deptId),
          data.count.toString(),
          formatCurrency(data.totalCost),
          formatCurrency(data.totalNBV),
          formatCurrency(data.totalCost - data.totalNBV),
        ]),
      };

    case 'fully-depreciated':
      const fullyDepreciated = filteredAssets.filter(asset => {
        const { netBookValue } = calculateAssetDepreciation(asset);
        return netBookValue <= asset.residualValue;
      });
      return {
        title: 'Fully Depreciated Assets Report',
        generatedAt,
        dateRange: dateRangeStr,
        headers: ['Asset ID', 'Name', 'Category', 'Purchase Date', 'Purchase Cost', 'Residual Value', 'Department'],
        rows: fullyDepreciated.map(asset => [
          asset.id,
          asset.name,
          getCategoryName(asset.categoryId),
          format(new Date(asset.purchaseDate), 'PP'),
          formatCurrency(asset.purchaseCost),
          formatCurrency(asset.residualValue),
          getDepartmentName(asset.departmentId),
        ]),
      };

    default:
      return {
        title: 'Unknown Report',
        generatedAt,
        headers: [],
        rows: [],
      };
  }
}

// Export to CSV (Excel compatible)
export function exportToExcel(reportData: ReportData): void {
  const { title, generatedAt, headers, rows } = reportData;
  
  // Create CSV content
  const csvContent = [
    [title],
    [`Generated: ${generatedAt}`],
    ...(reportData.dateRange ? [[`Date Range: ${reportData.dateRange}`]] : []),
    [],
    headers,
    ...rows,
  ]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  // Create and download file
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${title.replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Export to PDF (using printable HTML)
export function exportToPDF(reportData: ReportData): void {
  const { title, generatedAt, headers, rows } = reportData;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to download PDF reports');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
          padding: 40px;
          color: #1a1a1a;
        }
        .header { 
          text-align: center; 
          margin-bottom: 30px; 
          padding-bottom: 20px;
          border-bottom: 2px solid #0d9488;
        }
        .header h1 { 
          font-size: 24px; 
          color: #0d9488;
          margin-bottom: 8px;
        }
        .header p { 
          font-size: 12px; 
          color: #666; 
        }
        .logo {
          font-size: 14px;
          font-weight: 600;
          color: #0d9488;
          margin-bottom: 10px;
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 20px;
          font-size: 11px;
        }
        th { 
          background: #0d9488; 
          color: white; 
          padding: 10px 8px; 
          text-align: left;
          font-weight: 600;
        }
        td { 
          padding: 8px; 
          border-bottom: 1px solid #e5e5e5;
        }
        tr:nth-child(even) { 
          background: #f9fafb; 
        }
        tr:hover {
          background: #f0fdfa;
        }
        .footer { 
          margin-top: 40px; 
          text-align: center; 
          font-size: 10px; 
          color: #888;
          padding-top: 20px;
          border-top: 1px solid #e5e5e5;
        }
        @media print {
          body { padding: 20px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">Asset Management & Depreciation System - Tanzania</div>
        <h1>${title}</h1>
        <p>Generated: ${generatedAt}</p>
        ${reportData.dateRange ? `<p style="margin-top: 4px; font-weight: 500;">Date Range: ${reportData.dateRange}</p>` : ''}
      </div>
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(row => `
            <tr>
              ${row.map(cell => `<td>${cell}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="footer">
        <p>Asset Management & Depreciation System - Confidential Report</p>
        <p>Page 1 of 1 | Total Records: ${rows.length}</p>
      </div>
      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() {
            window.close();
          };
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
