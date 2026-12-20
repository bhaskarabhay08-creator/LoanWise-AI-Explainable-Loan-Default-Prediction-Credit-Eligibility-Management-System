import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiskIndicator } from '../components/RiskBadge';
import { type TrainedMLPipeline, runComprehensivePrediction } from '../ml/trainModels';
import type { CustomerProfile, PricingConfig } from '../types';
import {
  buildAmortizationSchedule,
  calculateEMI,
  formatINR,
  formatINRCompact,
  formatPercent,
} from '../utils/formatters';

interface CustomerCalculatorProps {
  customer: CustomerProfile;
  pipeline: TrainedMLPipeline;
  pricing: PricingConfig;
}

export function CustomerCalculator({
  customer,
  pipeline,
  pricing,
}: CustomerCalculatorProps) {
  const [loanAmount, setLoanAmount] = useState(customer.requestedLoanAmount);
  const [interestRate, setInterestRate] = useState(9.5);
  const [tenureYears, setTenureYears] = useState(customer.requestedTenureYears);
  const [monthlyIncome, setMonthlyIncome] = useState(customer.monthlyIncome);
  const [existingEMI, setExistingEMI] = useState(customer.existingMonthlyEMI);

  const resetValues = () => {
    setLoanAmount(customer.requestedLoanAmount);
    setInterestRate(9.5);
    setTenureYears(customer.requestedTenureYears);
    setMonthlyIncome(customer.monthlyIncome);
    setExistingEMI(customer.existingMonthlyEMI);
  };

  const results = useMemo(() => {
    const monthlyEMI = Math.round(calculateEMI(loanAmount, interestRate, tenureYears));
    const totalMonths = Math.round(tenureYears * 12);
    const totalRepayment = Math.round(monthlyEMI * totalMonths);
    const totalInterest = Math.max(0, totalRepayment - loanAmount);
    const totalEMIBurden = existingEMI + monthlyEMI;
    const dtiPercent = (totalEMIBurden / Math.max(1, monthlyIncome)) * 100;

    const affordability =
      dtiPercent <= 30
        ? { label: 'Comfortable', color: 'text-[#15803D]' }
        : dtiPercent <= 45
          ? { label: 'Moderate', color: 'text-[#3267A8]' }
          : dtiPercent <= 55
            ? { label: 'Stretched', color: 'text-[#B45309]' }
            : { label: 'High Burden', color: 'text-[#B91C1C]' };

    // Real-time ML re-prediction using current what-if parameters
    const mlUpdate = runComprehensivePrediction(
      pipeline,
      {
        age: customer.age,
        employmentType: customer.employmentType,
        employmentYears: customer.employmentYears,
        annualIncome: monthlyIncome * 12,
        monthlyIncome,
        existingLoanAmount: Math.max(0, existingEMI * 30),
        existingMonthlyEMI: existingEMI,
        requestedLoanAmount: loanAmount,
        requestedTenureYears: tenureYears,
        creditScore: customer.creditScore,
        repaymentHistory: customer.repaymentHistory,
        repaymentHistoryScore: customer.repaymentHistoryScore,
      },
      pricing
    );

    const schedule = buildAmortizationSchedule(loanAmount, interestRate, tenureYears);

    return {
      monthlyEMI,
      totalRepayment,
      totalInterest,
      totalEMIBurden,
      dtiPercent,
      affordability,
      mlUpdate,
      schedule,
    };
  }, [loanAmount, interestRate, tenureYears, monthlyIncome, existingEMI, customer, pipeline, pricing]);

  const pieData = [
    { name: 'Principal Amount', value: loanAmount, color: '#142B4A' },
    { name: 'Total Interest', value: results.totalInterest, color: '#3267A8' },
  ];

  const incomeAllocationData = [
    { name: 'Existing EMI', amount: existingEMI, color: '#64748B' },
    { name: 'Proposed EMI', amount: results.monthlyEMI, color: '#3267A8' },
    {
      name: 'Remaining Income',
      amount: Math.max(0, monthlyIncome - results.totalEMIBurden),
      color: '#15803D',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Controls Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[16px] font-bold text-[#142B4A]">Loan Parameters</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust sliders to recalculate EMI and ML risk immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={resetValues}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#142B4A] border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-5">
            {/* Loan Amount */}
            <div>
              <div className="flex justify-between items-baseline text-sm mb-2">
                <label className="font-medium text-[#0F1F33]">Loan Amount</label>
                <span className="font-mono font-bold text-[#142B4A] tabular-nums">
                  {formatINR(loanAmount)}
                </span>
              </div>
              <input
                type="range"
                min={50000}
                max={7500000}
                step={25000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="loan-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>₹50K</span>
                <span>₹75L</span>
              </div>
            </div>

            {/* Interest Rate */}
            <div>
              <div className="flex justify-between items-baseline text-sm mb-2">
                <label className="font-medium text-[#0F1F33]">Interest Rate (% p.a.)</label>
                <span className="font-mono font-bold text-[#142B4A] tabular-nums">
                  {interestRate.toFixed(2)}%
                </span>
              </div>
              <input
                type="range"
                min={7.0}
                max={18.0}
                step={0.25}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="loan-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>7.0%</span>
                <span>18.0%</span>
              </div>
            </div>

            {/* Loan Tenure */}
            <div>
              <div className="flex justify-between items-baseline text-sm mb-2">
                <label className="font-medium text-[#0F1F33]">Loan Tenure</label>
                <span className="font-mono font-bold text-[#142B4A] tabular-nums">
                  {tenureYears} {tenureYears === 1 ? 'Year' : 'Years'} ({tenureYears * 12} mo)
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="loan-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>1 Year</span>
                <span>20 Years</span>
              </div>
            </div>

            {/* Monthly Income */}
            <div>
              <div className="flex justify-between items-baseline text-sm mb-2">
                <label className="font-medium text-[#0F1F33]">Monthly Income</label>
                <span className="font-mono font-bold text-[#142B4A] tabular-nums">
                  {formatINR(monthlyIncome)}
                </span>
              </div>
              <input
                type="range"
                min={20000}
                max={500000}
                step={5000}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                className="loan-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>₹20K</span>
                <span>₹5L</span>
              </div>
            </div>

            {/* Existing EMI */}
            <div>
              <div className="flex justify-between items-baseline text-sm mb-2">
                <label className="font-medium text-[#0F1F33]">Existing Monthly EMI</label>
                <span className="font-mono font-bold text-[#142B4A] tabular-nums">
                  {formatINR(existingEMI)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200000}
                step={1000}
                value={existingEMI}
                onChange={(e) => setExistingEMI(Number(e.target.value))}
                className="loan-slider"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>₹0</span>
                <span>₹2L</span>
              </div>
            </div>
          </div>
        </section>

        {/* Calculated Results & Breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">Instant Repayment Summary</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Monthly EMI</div>
                <div className="text-2xl font-bold font-mono text-[#142B4A] tabular-nums mt-1">
                  {formatINR(results.monthlyEMI)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Interest</div>
                <div className="text-xl font-bold font-mono text-[#3267A8] tabular-nums mt-1">
                  {formatINR(results.totalInterest)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Repayment</div>
                <div className="text-xl font-bold font-mono text-[#0F1F33] tabular-nums mt-1">
                  {formatINR(results.totalRepayment)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Projected DTI Ratio</div>
                <div className="text-lg font-bold font-mono text-[#0F1F33] tabular-nums mt-1">
                  {formatPercent(results.dtiPercent, 1)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Affordability</div>
                <div className={`text-lg font-bold mt-1 ${results.affordability.color}`}>
                  {results.affordability.label}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Updated Eligibility</div>
                <div className="text-lg font-bold font-mono text-[#0F1F33] tabular-nums mt-1">
                  {formatINRCompact(results.mlUpdate.eligibility.maxLoanAmount)}
                </div>
              </div>
            </div>

            {/* Dual Mini Charts: Principal vs Interest + Monthly Allocation */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="h-[220px]">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  Principal vs Total Interest
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {pieData.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: unknown) => formatINR(Number(v))}
                      contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11.5px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="h-[220px]">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  Monthly Income Allocation
                </div>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart
                    data={incomeAllocationData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 10.5, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      formatter={(v: unknown) => formatINR(Number(v))}
                      contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                    />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={32}>
                      {incomeAllocationData.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Live ML Risk Output Banner */}
          <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">Live ML Ensemble Risk Assessment</div>
              <div className="text-sm text-[#0F1F33] mt-0.5 tabular-nums">
                Predicted default probability:{' '}
                <strong className="font-mono">
                  {formatPercent(results.mlUpdate.ensembleProbability * 100, 1)}
                </strong>{' '}
                · Eligibility score:{' '}
                <strong className="font-mono">{results.mlUpdate.eligibility.eligibilityScore}%</strong>
              </div>
            </div>
            <RiskIndicator risk={results.mlUpdate.riskCategory} />
          </div>
        </section>
      </div>

      {/* Yearly Amortization Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Yearly Principal & Interest Repayment Schedule
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Reducing-balance schedule showing remaining loan balance over {tenureYears} {tenureYears === 1 ? 'year' : 'years'}.
          </p>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={results.schedule}
              margin={{ top: 10, right: 20, left: 6, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => formatINRCompact(v)}
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={74}
              />
              <Tooltip
                formatter={(v: unknown) => formatINR(Number(v))}
                contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="remainingBalance"
                name="Remaining Balance"
                stroke="#142B4A"
                fill="#142B4A"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="principalPaid"
                name="Annual Principal Paid"
                stroke="#15803D"
                fill="#15803D"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="interestPaid"
                name="Annual Interest Paid"
                stroke="#3267A8"
                fill="#3267A8"
                fillOpacity={0.12}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
