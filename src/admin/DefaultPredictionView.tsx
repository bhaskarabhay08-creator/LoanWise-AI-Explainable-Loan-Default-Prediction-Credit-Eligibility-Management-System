import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiskIndicator } from '../components/RiskBadge';
import type { ComprehensivePrediction, CustomerProfile } from '../types';
import { formatINRCompact, formatPercent } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
}

export function DefaultPredictionView({
  enrichedCustomers,
  onExplainCustomer,
}: {
  enrichedCustomers: EnrichedCustomer[];
  onExplainCustomer: (id: string) => void;
}) {
  const [sortBy, setSortBy] = useState<'probDesc' | 'probAsc' | 'scoreAsc'>('probDesc');

  const sorted = [...enrichedCustomers].sort((a, b) => {
    if (sortBy === 'probDesc') return b.prediction.ensembleProbability - a.prediction.ensembleProbability;
    if (sortBy === 'probAsc') return a.prediction.ensembleProbability - b.prediction.ensembleProbability;
    return a.customer.creditScore - b.customer.creditScore;
  });

  // Model agreement summary
  const allAgree = enrichedCustomers.filter(({ prediction }) => {
    const r1 = prediction.logisticRegression.riskCategory;
    const r2 = prediction.decisionTree.riskCategory;
    const r3 = prediction.randomForest.riskCategory;
    return r1 === r2 && r2 === r3;
  }).length;

  const avgLR =
    enrichedCustomers.reduce((s, e) => s + e.prediction.logisticRegression.probability, 0) /
    Math.max(1, enrichedCustomers.length);
  const avgDT =
    enrichedCustomers.reduce((s, e) => s + e.prediction.decisionTree.probability, 0) /
    Math.max(1, enrichedCustomers.length);
  const avgRF =
    enrichedCustomers.reduce((s, e) => s + e.prediction.randomForest.probability, 0) /
    Math.max(1, enrichedCustomers.length);

  const comparisonChartData = sorted.slice(0, 8).map(({ customer, prediction }) => ({
    name: customer.name.split(' ')[0],
    LR: Number((prediction.logisticRegression.probability * 100).toFixed(1)),
    DT: Number((prediction.decisionTree.probability * 100).toFixed(1)),
    RF: Number((prediction.randomForest.probability * 100).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      {/* Agreement Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Unanimous Model Agreement</div>
          <div className="text-2xl font-bold font-mono text-[#142B4A] tabular-nums mt-1">
            {allAgree} / {enrichedCustomers.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {formatPercent((allAgree / Math.max(1, enrichedCustomers.length)) * 100, 0)} identical risk tier
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Mean Logistic Regression Prob.</div>
          <div className="text-2xl font-bold font-mono text-[#3267A8] tabular-nums mt-1">
            {formatPercent(avgLR * 100, 1)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Linear log-odds baseline</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Mean Decision Tree Prob.</div>
          <div className="text-2xl font-bold font-mono text-[#B45309] tabular-nums mt-1">
            {formatPercent(avgDT * 100, 1)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Single interpretable CART</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Mean Random Forest Prob.</div>
          <div className="text-2xl font-bold font-mono text-[#142B4A] tabular-nums mt-1">
            {formatPercent(avgRF * 100, 1)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Bagged tree ensemble</div>
        </div>
      </div>

      {/* Grouped Bar Chart comparing top 8 highest-risk profiles across 3 algorithms */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <h2 className="text-[16px] font-bold text-[#142B4A]">
          Cross-Model Default Probability Comparison
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Side-by-side predicted default probabilities (%) from Logistic Regression, Decision Tree, and Random Forest
        </p>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis unit="%" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip
                formatter={(v: unknown) => `${v}%`}
                contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="LR" name="Logistic Regression" fill="#3267A8" radius={[3, 3, 0, 0]} />
              <Bar dataKey="DT" name="Decision Tree" fill="#B45309" radius={[3, 3, 0, 0]} />
              <Bar dataKey="RF" name="Random Forest" fill="#142B4A" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Full Batch Prediction Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              Portfolio Prediction Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare every algorithm&apos;s risk output side by side.
            </p>
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'probDesc' | 'probAsc' | 'scoreAsc')}
            aria-label="Sort predictions"
            className="px-3 py-1.5 border border-slate-300 rounded-md text-xs font-medium bg-white"
          >
            <option value="probDesc">Sort: Highest Default Risk</option>
            <option value="probAsc">Sort: Lowest Default Risk</option>
            <option value="scoreAsc">Sort: Lowest Credit Score</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="text-left font-semibold px-4 py-3">Applicant</th>
                <th className="text-right font-semibold px-3 py-3">Loan Req.</th>
                <th className="text-right font-semibold px-3 py-3">Log. Reg.</th>
                <th className="text-right font-semibold px-3 py-3">Dec. Tree</th>
                <th className="text-right font-semibold px-3 py-3">Rand. Forest</th>
                <th className="text-right font-semibold px-3 py-3">Ensemble</th>
                <th className="text-left font-semibold px-3 py-3">Risk Level</th>
                <th className="text-right font-semibold px-4 py-3">Explain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map(({ customer, prediction }) => (
                <tr key={customer.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold text-[#142B4A]">{customer.name}</div>
                    <div className="text-xs font-mono text-slate-500">
                      {customer.accountNumber} · Score {customer.creditScore}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatINRCompact(customer.requestedLoanAmount)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatPercent(prediction.logisticRegression.probability * 100, 1)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatPercent(prediction.decisionTree.probability * 100, 1)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatPercent(prediction.randomForest.probability * 100, 1)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-[#0F1F33] tabular-nums whitespace-nowrap">
                    {formatPercent(prediction.ensembleProbability * 100, 1)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <RiskIndicator risk={prediction.riskCategory} compact />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onExplainCustomer(customer.id)}
                      className="text-xs font-semibold text-[#3267A8] hover:underline cursor-pointer"
                    >
                      Inspect XAI
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
