import { Asset, DepreciationSchedule, DepreciationMethod } from '@/types';

export function calculateStraightLineDepreciation(
  cost: number,
  residualValue: number,
  usefulLife: number
): {
  annualDepreciation: number;
  monthlyDepreciation: number;
} {
  const annualDepreciation = (cost - residualValue) / usefulLife;
  const monthlyDepreciation = annualDepreciation / 12;
  
  return {
    annualDepreciation,
    monthlyDepreciation,
  };
}

export function calculateReducingBalanceDepreciation(
  cost: number,
  residualValue: number,
  rate: number,
  yearsElapsed: number
): {
  annualDepreciation: number;
  monthlyDepreciation: number;
  currentBookValue: number;
} {
  let currentBookValue = cost;
  
  for (let i = 0; i < yearsElapsed; i++) {
    const depreciation = currentBookValue * (rate / 100);
    currentBookValue -= depreciation;
    if (currentBookValue < residualValue) {
      currentBookValue = residualValue;
      break;
    }
  }
  
  const annualDepreciation = currentBookValue * (rate / 100);
  const monthlyDepreciation = annualDepreciation / 12;
  
  return {
    annualDepreciation,
    monthlyDepreciation,
    currentBookValue,
  };
}

export function generateDepreciationSchedule(
  cost: number,
  residualValue: number,
  usefulLife: number,
  method: DepreciationMethod,
  rate?: number,
  purchaseDate?: string
): DepreciationSchedule[] {
  const schedule: DepreciationSchedule[] = [];
  let openingValue = cost;
  let accumulatedDepreciation = 0;
  
  const startYear = purchaseDate ? new Date(purchaseDate).getFullYear() : new Date().getFullYear();
  
  for (let year = 1; year <= usefulLife; year++) {
    let depreciation: number;
    
    if (method === 'straight_line') {
      depreciation = (cost - residualValue) / usefulLife;
    } else {
      depreciation = openingValue * ((rate || 20) / 100);
    }
    
    // Ensure we don't depreciate below residual value
    if (openingValue - depreciation < residualValue) {
      depreciation = openingValue - residualValue;
    }
    
    accumulatedDepreciation += depreciation;
    const closingValue = cost - accumulatedDepreciation;
    
    schedule.push({
      year: startYear + year - 1,
      openingValue,
      depreciation,
      accumulatedDepreciation,
      closingValue: Math.max(closingValue, residualValue),
    });
    
    openingValue = closingValue;
    
    if (closingValue <= residualValue) {
      break;
    }
  }
  
  return schedule;
}

export function calculateAssetDepreciation(asset: Asset): {
  annualDepreciation: number;
  monthlyDepreciation: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  yearsDepreciated: number;
} {
  const purchaseDate = new Date(asset.purchaseDate);
  const today = new Date();
  const yearsElapsed = Math.floor(
    (today.getTime() - purchaseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
  );
  const yearsDepreciated = Math.min(yearsElapsed, asset.usefulLife);
  
  if (asset.depreciationMethod === 'straight_line') {
    const { annualDepreciation, monthlyDepreciation } = calculateStraightLineDepreciation(
      asset.purchase_cost,
      asset.residualValue,
      asset.usefulLife
    );
    
    const accumulatedDepreciation = Math.min(
      annualDepreciation * yearsDepreciated,
      asset.purchase_cost - asset.residualValue
    );
    
    const netBookValue = asset.purchase_cost - accumulatedDepreciation;
    
    return {
      annualDepreciation,
      monthlyDepreciation,
      accumulatedDepreciation,
      netBookValue,
      yearsDepreciated,
    };
  } else {
    // Reducing balance method
    let openingValue = asset.purchase_cost;
    let accumulatedDepreciation = 0;
    const rate = asset.depreciationRate || 20;
    
    for (let i = 0; i < yearsDepreciated; i++) {
      const depreciation = openingValue * (rate / 100);
      if (openingValue - depreciation < asset.residualValue) {
        accumulatedDepreciation += openingValue - asset.residualValue;
        break;
      }
      accumulatedDepreciation += depreciation;
      openingValue -= depreciation;
    }
    
    const netBookValue = asset.purchase_cost - accumulatedDepreciation;
    const annualDepreciation = netBookValue * (rate / 100);
    const monthlyDepreciation = annualDepreciation / 12;
    
    return {
      annualDepreciation,
      monthlyDepreciation,
      accumulatedDepreciation,
      netBookValue,
      yearsDepreciated,
    };
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('sw-TZ', {
    style: 'currency',
    currency: 'TZS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}TZS ${(abs / 1_000_000_000).toFixed(2)}B`;
  } else if (abs >= 1_000_000) {
    return `${sign}TZS ${(abs / 1_000_000).toFixed(2)}M`;
  } else if (abs >= 1_000) {
    return `${sign}TZS ${(abs / 1_000).toFixed(2)}K`;
  }
  return `${sign}TZS ${abs}`;
}

export function calculateTotalAssetValue(assets: Asset[]): number {
  return assets.reduce((total, asset) => total + asset.purchase_cost, 0);
}

export function calculateTotalNetBookValue(assets: Asset[]): number {
  return assets.reduce((total, asset) => {
    const { netBookValue } = calculateAssetDepreciation(asset);
    return total + netBookValue;
  }, 0);
}

export function calculateTotalDepreciation(assets: Asset[]): number {
  return assets.reduce((total, asset) => {
    const { accumulatedDepreciation } = calculateAssetDepreciation(asset);
    return total + accumulatedDepreciation;
  }, 0);
}
