/**
 * Formats numbers using Indian numbering system (Lakhs / Crores), e.g., ₹5,00,000
 */
export function formatINR(amount: number, showDecimals = false): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: showDecimals ? 2 : 0,
    minimumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.round(showDecimals ? amount * 100 : amount) / (showDecimals ? 100 : 1));
}

export function formatINRCompact(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)} K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatNumberIN(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

/**
 * Standard reducing-balance EMI calculation:
 * EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 */
export function calculateEMI(
  principal: number,
  annualRatePercent: number,
  tenureYears: number
): number {
  if (principal <= 0 || tenureYears <= 0) return 0;
  const months = Math.round(tenureYears * 12);
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

/**
 * Generates yearly amortization schedule for charting principal vs interest repayment
 */
export interface AmortizationYearPoint {
  year: number;
  label: string;
  principalPaid: number;
  interestPaid: number;
  remainingBalance: number;
  cumulativePaid: number;
}

export function buildAmortizationSchedule(
  principal: number,
  annualRatePercent: number,
  tenureYears: number
): AmortizationYearPoint[] {
  if (principal <= 0 || tenureYears <= 0) return [];
  const totalMonths = Math.max(1, Math.round(tenureYears * 12));
  const monthlyRate = annualRatePercent / 12 / 100;
  const emi = calculateEMI(principal, annualRatePercent, tenureYears);
  let balance = principal;
  let cumulativePaid = 0;
  const points: AmortizationYearPoint[] = [];

  for (let year = 1; year <= Math.ceil(tenureYears); year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    const monthsThisYear = year === Math.ceil(tenureYears)
      ? totalMonths - (year - 1) * 12
      : 12;

    for (let m = 0; m < monthsThisYear && balance > 0; m++) {
      const interest = balance * monthlyRate;
      const principalComponent = Math.min(balance, Math.max(0, emi - interest));
      yearInterest += interest;
      yearPrincipal += principalComponent;
      balance = Math.max(0, balance - principalComponent);
      cumulativePaid += interest + principalComponent;
    }

    points.push({
      year,
      label: `Yr ${year}`,
      principalPaid: Math.round(yearPrincipal),
      interestPaid: Math.round(yearInterest),
      remainingBalance: Math.round(balance),
      cumulativePaid: Math.round(cumulativePaid),
    });
  }

  return points;
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
