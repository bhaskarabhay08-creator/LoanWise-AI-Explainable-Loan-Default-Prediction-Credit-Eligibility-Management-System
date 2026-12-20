import { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  Calculator,
  Calendar,
  CheckCircle2,
  CreditCard,
  Info,
  Percent,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RingGauge } from '../components/CreditGauge';
import { DecisionPathView } from '../components/DecisionPathView';
import { MetricCard } from '../components/MetricCard';
import { RiskIndicator, getCreditScoreCategory, getRiskBgSoft } from '../components/RiskBadge';
import type { ComprehensivePrediction, CustomerProfile, PricingConfig } from '../types';
import { formatINR, formatINRCompact, formatPercent } from '../utils/formatters';

interface CustomerOverviewProps {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
  pricing: PricingConfig;
  onNavigateCalculator: () => void;
  onNavigateProfile: () => void;
  showEligibilityFocus?: boolean;
}

export function CustomerOverview({
  customer,
  prediction,
  pricing,
  onNavigateCalculator,
  onNavigateProfile,
  showEligibilityFocus = false,
}: CustomerOverviewProps) {
  const [quickIncome, setQuickIncome] = useState(customer.monthlyIncome);
  const [quickDebt, setQuickDebt] = useState(customer.existingMonthlyEMI);

  const dtiPercent =
    (customer.existingMonthlyEMI / Math.max(1, customer.monthlyIncome)) * 100;
  const scoreCategory = getCreditScoreCategory(customer.creditScore);
  const { eligibility } = prediction;

  // Quick interactive mini estimate matching screenshot aesthetic
  const quickMaxEMI = Math.max(0, quickIncome * (pricing.maxDtiForEligibility / 100) - quickDebt);
  const r = eligibility.estimatedInterestRateMid / 12 / 100;
  const n = Math.max(12, customer.requestedTenureYears * 12);
  const quickLoanEstimate = Math.max(
    0,
    Math.round(((quickMaxEMI * (1 - Math.pow(1 + r, -n))) / Math.max(r, 1e-6)) / 10_000) * 10_000
  );

  // Normalized factor strength bars (0-100%) grounded strictly in borrower features
  const factorBars = [
    {
      label: 'Income Stability',
      score: Math.round(prediction.features.employmentStability * 10),
    },
    {
      label: 'Credit History',
      score: Math.round(((customer.creditScore - 300) / 600) * 100),
    },
    {
      label: 'Repayment Track',
      score: Math.round(prediction.features.repaymentHistory),
    },
    {
      label: 'Debt Capacity',
      score: Math.round(Math.max(5, Math.min(100, 100 - dtiPercent * 1.4))),
    },
    {
      label: 'Loan-to-Income Safety',
      score: Math.round(Math.max(8, Math.min(100, 100 - prediction.features.loanToIncome * 22))),
    },
  ];

  const gaugeColor =
    prediction.riskCategory === 'Low Risk'
      ? '#15803D'
      : prediction.riskCategory === 'Medium Risk'
        ? '#B45309'
        : '#B91C1C';

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="Annual / Monthly Income"
          value={formatINRCompact(customer.annualIncome)}
          subtext={`${formatINR(customer.monthlyIncome)} / month`}
          icon={Wallet}
          iconBg="bg-[#3267A8]/10"
          iconColor="text-[#3267A8]"
        />
        <MetricCard
          label="Synthetic Credit Score"
          value={`${customer.creditScore} / 900`}
          subtext={`${scoreCategory.label} · Demo bureau score`}
          icon={ShieldCheck}
          iconBg="bg-[#15803D]/10"
          iconColor="text-[#15803D]"
        />
        <MetricCard
          label="Existing Loan / EMI"
          value={formatINRCompact(customer.existingLoanAmount)}
          subtext={`${formatINR(customer.existingMonthlyEMI)} / mo · DTI ${formatPercent(dtiPercent, 1)}`}
          icon={CreditCard}
          iconBg="bg-[#B45309]/10"
          iconColor="text-[#B45309]"
        />
        <MetricCard
          label="Est. Loan Eligibility"
          value={formatINRCompact(eligibility.maxLoanAmount)}
          subtext={`${eligibility.estimatedInterestRateMin}%–${eligibility.estimatedInterestRateMax}% p.a. indicative`}
          icon={Banknote}
          iconBg="bg-[#142B4A]/10"
          iconColor="text-[#142B4A]"
        />
      </div>

      {/* Main 3-Column Row mirroring reference layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Loan Eligibility Result */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#3267A8]" />
              <span>Loan Eligibility Result</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Derived from ensemble ML default probability ({formatPercent(prediction.ensembleProbability * 100, 1)})
            </p>

            <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
              <RingGauge
                value={eligibility.eligibilityScore}
                label="Eligibility"
                sublabel="Score"
                color={gaugeColor}
                size={156}
              />

              <div className="flex-1 w-full space-y-3">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-semibold ${getRiskBgSoft(prediction.riskCategory)}`}
                >
                  {prediction.riskCategory === 'Low Risk' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {eligibility.eligible ? 'Likely Eligible for Review' : 'Requires Enhanced Review'}
                  </span>
                </div>

                <div>
                  <div className="text-xs text-slate-500">Estimated Maximum Loan Amount</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[#0F1F33] mt-0.5">
                    {formatINR(eligibility.maxLoanAmount)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Suggested Tenure</span>
                    </div>
                    <div className="font-semibold text-[#0F1F33] mt-0.5">
                      {eligibility.suggestedTenureYears} Years
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" />
                      <span>Est. Interest Rate</span>
                    </div>
                    <div className="font-semibold font-mono text-[#0F1F33] mt-0.5 tabular-nums">
                      {eligibility.estimatedInterestRateMin}%–{eligibility.estimatedInterestRateMax}% p.a.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <RiskIndicator risk={prediction.riskCategory} compact />
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">
                Est. EMI on {formatINRCompact(customer.requestedLoanAmount)}:{' '}
                <strong className="font-mono text-[#0F1F33] tabular-nums">
                  {formatINR(eligibility.estimatedMonthlyEMI)}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onNavigateCalculator}
              className="text-[#3267A8] font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              Adjust in calculator
            </button>
          </div>
        </section>

        {/* Key Profile Strength Factors */}
        <section className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col">
          <h2 className="text-[16px] font-bold text-[#142B4A]">Key Risk Factors</h2>
          <p className="text-xs text-slate-500 mt-1">Relative borrower profile strengths</p>

          <div className="mt-4 flex-1 min-h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={factorBars}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={118}
                  tick={{ fill: '#334155', fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: unknown) => [`${v}%`, 'Profile Index']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={14} background={{ fill: '#F1F5F9', radius: 4 }}>
                  {factorBars.map((item, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        item.score >= 70
                          ? '#2563EB'
                          : item.score >= 45
                            ? '#3B82F6'
                            : '#94A3B8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Explainable AI Contribution Summary */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              Why This Prediction?
            </h2>
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 mt-2.5 leading-relaxed">
              {prediction.summaryText}
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {prediction.logisticRegression.contributions.slice(0, 5).map((factor) => {
                const lowersRisk = factor.direction === 'reduces_risk';
                return (
                  <div
                    key={factor.featureKey}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-semibold ${lowersRisk ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
                      >
                        {lowersRisk ? '↓ Lowers risk · ' : '↑ Raises risk · '}
                      </span>
                      <span className="text-[#0F1F33]">{factor.label}</span>
                    </div>
                    <span
                      className={`font-mono font-semibold tabular-nums shrink-0 ${
                        lowersRisk ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {factor.contribution >= 0 ? '+' : ''}
                      {factor.contribution.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Logistic Regression log-odds: <strong className="font-mono text-[#0F1F33]">{prediction.logisticRegression.logOdds.toFixed(2)}</strong></span>
            <button
              type="button"
              onClick={onNavigateProfile}
              className="text-[#3267A8] font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              Credit profile
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Account Details, Mini What-If Estimator & Employment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[16px] font-bold text-[#142B4A] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#3267A8]" />
              <span>Account & Employment Snapshot</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">#{customer.accountNumber}</span>
          </div>
          <dl className="divide-y divide-slate-100 text-sm">
            {[
              ['Customer Name', customer.name],
              ['City', customer.city],
              ['Employment Type', customer.employmentType],
              ['Employment Stability', `${customer.employmentYears} years (${prediction.features.employmentStability.toFixed(1)}/10)`],
              ['Existing Monthly EMI', formatINR(customer.existingMonthlyEMI)],
              ['Debt-to-Income Ratio', formatPercent(dtiPercent, 1)],
              ['Repayment History', `${customer.repaymentHistory} (${customer.repaymentHistoryScore}/100)`],
            ].map(([label, val]) => (
              <div key={label} className="py-2 flex items-center justify-between gap-4">
                <dt className="text-slate-500 text-xs">{label}</dt>
                <dd className="text-[#0F1F33] font-medium text-right text-[13px] tabular-nums">{val}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Quick What-If Calculator */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#3267A8]" />
              <span>Quick What-If Estimator</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Test how income or existing EMI changes indicative loan capacity.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Monthly Income (₹)
                </label>
                <input
                  type="number"
                  min={15000}
                  step={5000}
                  value={quickIncome}
                  onChange={(e) => setQuickIncome(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Existing Monthly EMI (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={quickDebt}
                  onChange={(e) => setQuickDebt(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
                />
              </div>
            </div>

            <div className="mt-4 p-3.5 rounded-md bg-[#ECFDF3] border border-[#BBF7D0]">
              <div className="text-xs font-medium text-[#15803D]">
                Indicative Loan Capacity ({customer.requestedTenureYears} yrs @ {eligibility.estimatedInterestRateMid}% p.a.)
              </div>
              <div className="text-xl font-bold font-mono text-[#0F1F33] tabular-nums mt-0.5">
                {formatINR(quickLoanEstimate)}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                Available monthly EMI headroom: <span className="font-mono">{formatINR(quickMaxEMI)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateCalculator}
            className="mt-4 w-full py-2.5 px-4 bg-[#142B4A] hover:bg-[#1C3A63] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            Open Full Interactive Calculator
          </button>
        </section>

        {/* Model Agreement Snapshot */}
        <section className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">3-Model Risk Check</h2>
            <p className="text-xs text-slate-500 mt-1">Default probability by algorithm</p>

            <div className="mt-4 space-y-3.5">
              {[
                {
                  name: 'Logistic Regression',
                  prob: prediction.logisticRegression.probability,
                  risk: prediction.logisticRegression.riskCategory,
                },
                {
                  name: 'Decision Tree',
                  prob: prediction.decisionTree.probability,
                  risk: prediction.decisionTree.riskCategory,
                },
                {
                  name: 'Random Forest',
                  prob: prediction.randomForest.probability,
                  risk: prediction.randomForest.riskCategory,
                },
              ].map((m) => (
                <div key={m.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[#0F1F33]">{m.name}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatPercent(m.prob * 100, 1)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(3, m.prob * 100))}%`,
                        backgroundColor:
                          m.risk === 'Low Risk'
                            ? '#15803D'
                            : m.risk === 'Medium Risk'
                              ? '#B45309'
                              : '#B91C1C',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#3267A8]" />
            <span>Results are indicative estimates only and never guarantee loan approval.</span>
          </div>
        </section>
      </div>

      {/* When viewing the dedicated Eligibility tab, show exact Decision Tree path and formula transparency */}
      {showEligibilityFocus && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            How Your Eligibility Was Calculated (Decision Tree Trace)
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Exact split path taken by the trained CART Decision Tree alongside your DTI capacity formula (max {pricing.maxDtiForEligibility}% of monthly income toward total EMIs).
          </p>
          <DecisionPathView prediction={prediction.decisionTree} />
        </section>
      )}
    </div>
  );
}
