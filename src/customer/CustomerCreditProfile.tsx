import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { CreditScoreGauge } from '../components/CreditGauge';
import { ContributionChart } from '../components/ExplanationChart';
import { RiskIndicator, getCreditScoreCategory } from '../components/RiskBadge';
import type { ComprehensivePrediction, CustomerProfile } from '../types';
import { formatINR, formatPercent } from '../utils/formatters';

export function CustomerCreditProfile({
  customer,
  prediction,
}: {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
}) {
  const category = getCreditScoreCategory(customer.creditScore);
  const dtiPercent =
    (customer.existingMonthlyEMI / Math.max(1, customer.monthlyIncome)) * 100;

  return (
    <div className="space-y-6">
      {/* Synthetic score disclaimer banner */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3 flex items-start gap-3 text-xs text-[#92400E]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Synthetic Credit Score Notice:</strong> The credit score displayed here ({customer.creditScore} / 900) is a fictional demonstration figure created for this AI/ML project. It is <strong>not</strong> an official CIBIL, Experian, Equifax, or CRIF High Mark bureau score.
        </span>
      </div>

      {/* Top Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center text-center">
          <h2 className="text-[16px] font-bold text-[#142B4A] mb-3">
            Credit Score Assessment
          </h2>
          <CreditScoreGauge score={customer.creditScore} />
          <div className="mt-4 space-y-1">
            <div className={`text-sm font-bold ${category.textClass}`}>
              Category: {category.label}
            </div>
            <p className="text-xs text-slate-500 max-w-[34ch]">
              Based on simulated payment punctuality, credit utilization, employment duration, and existing obligations.
            </p>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A] mb-4">
            Obligations, Income & Risk Profile
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            {[
              ['Annual Income', formatINR(customer.annualIncome)],
              ['Monthly Income', formatINR(customer.monthlyIncome)],
              ['Existing Loan Balance', formatINR(customer.existingLoanAmount)],
              ['Existing Monthly EMI', formatINR(customer.existingMonthlyEMI)],
              ['Debt-to-Income Ratio', formatPercent(dtiPercent, 1)],
              ['Employment Type', customer.employmentType],
              ['Employment Tenure', `${customer.employmentYears} years`],
              ['Repayment Score', `${customer.repaymentHistoryScore} / 100 (${customer.repaymentHistory})`],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-center justify-between py-2 border-b border-slate-100 gap-3"
              >
                <span className="text-xs text-slate-500">{label}</span>
                <span className="font-mono font-semibold text-[#0F1F33] text-[13px] tabular-nums text-right">
                  {val}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">Current ML Risk Assessment</div>
              <div className="text-xs text-slate-600 mt-0.5">
                Ensemble default probability: <strong className="font-mono">{formatPercent(prediction.ensembleProbability * 100, 1)}</strong>
              </div>
            </div>
            <RiskIndicator risk={prediction.riskCategory} />
          </div>
        </section>
      </div>

      {/* 12-Month Repayment History Grid */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              12-Month Repayment History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated monthly installment status for demo account {customer.accountNumber}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> On Time
            </span>
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" /> Late
            </span>
            <span className="inline-flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-[#B91C1C]" /> Missed
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2.5">
          {customer.monthlyRepayments.map((m) => {
            const isOnTime = m.status === 'On Time';
            const isMissed = m.status === 'Missed';
            return (
              <div
                key={m.month}
                className={`border rounded-md p-2.5 text-center ${
                  isOnTime
                    ? 'bg-[#ECFDF3] border-[#BBF7D0]'
                    : isMissed
                      ? 'bg-[#FEF2F2] border-[#FECACA]'
                      : 'bg-[#FFFBEB] border-[#FDE68A]'
                }`}
              >
                <div className="text-xs font-semibold text-[#0F1F33]">{m.month}</div>
                <div className="my-1.5 flex justify-center">
                  {isOnTime ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  ) : isMissed ? (
                    <XCircle className="w-4 h-4 text-[#B91C1C]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                  )}
                </div>
                <div className="text-[10px] text-slate-600 leading-tight">{m.status}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature Contribution Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <h2 className="text-[16px] font-bold text-[#142B4A]">
          Feature Impact on Predicted Default Risk
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Logistic Regression additive log-odds contributions. Green bars (left) reduce default risk; red bars (right) elevate default risk.
        </p>
        <ContributionChart contributions={prediction.logisticRegression.contributions} />
      </section>
    </div>
  );
}
