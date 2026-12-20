import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { RiskCategory } from '../types';

export function RiskIndicator({
  risk,
  compact = false,
}: {
  risk: RiskCategory;
  compact?: boolean;
}) {
  if (risk === 'Low Risk') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-[#15803D] whitespace-nowrap ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        <CheckCircle2 className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>Low Risk</span>
      </span>
    );
  }
  if (risk === 'Medium Risk') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-[#B45309] whitespace-nowrap ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        <AlertTriangle className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>Medium Risk</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] whitespace-nowrap ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      <ShieldAlert className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
      <span>High Risk</span>
    </span>
  );
}

export function getRiskTextColor(risk: RiskCategory): string {
  if (risk === 'Low Risk') return 'text-[#15803D]';
  if (risk === 'Medium Risk') return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}

export function getRiskBgSoft(risk: RiskCategory): string {
  if (risk === 'Low Risk') return 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]';
  if (risk === 'Medium Risk') return 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]';
  return 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]';
}

export function getCreditScoreCategory(score: number): {
  label: string;
  color: string;
  textClass: string;
} {
  if (score >= 780) return { label: 'Excellent', color: '#15803D', textClass: 'text-[#15803D]' };
  if (score >= 720) return { label: 'Good', color: '#3267A8', textClass: 'text-[#3267A8]' };
  if (score >= 650) return { label: 'Fair', color: '#B45309', textClass: 'text-[#B45309]' };
  return { label: 'Needs Improvement', color: '#B91C1C', textClass: 'text-[#B91C1C]' };
}
