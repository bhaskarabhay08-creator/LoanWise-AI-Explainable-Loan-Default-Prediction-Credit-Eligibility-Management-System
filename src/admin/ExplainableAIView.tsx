import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DecisionPathView } from '../components/DecisionPathView';
import { ContributionChart } from '../components/ExplanationChart';
import { RiskIndicator } from '../components/RiskBadge';
import type { TrainedMLPipeline } from '../ml/trainModels';
import type { ComprehensivePrediction, CustomerProfile } from '../types';
import { formatPercent } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
}

interface ExplainableAIViewProps {
  pipeline: TrainedMLPipeline;
  enrichedCustomers: EnrichedCustomer[];
  selectedCustomerId: string;
  onSelectCustomer: (id: string) => void;
}

export function ExplainableAIView({
  pipeline,
  enrichedCustomers,
  selectedCustomerId,
  onSelectCustomer,
}: ExplainableAIViewProps) {
  const selected =
    enrichedCustomers.find((e) => e.customer.id === selectedCustomerId) ??
    enrichedCustomers[0];

  const globalImpData = pipeline.featureImportances.map((item) => ({
    name: item.label.replace('Requested ', '').replace(' Score', ''),
    randomForestGini: Number((item.forestGiniImportance * 100).toFixed(1)),
    decisionTreeGini: Number((item.treeGiniImportance * 100).toFixed(1)),
    permutationDrop: Number((item.permutationImportance * 100).toFixed(2)),
    logisticCoef: item.logisticCoef,
  }));

  return (
    <div className="space-y-6">
      {/* Individual Customer XAI Selector & Breakdown */}
      {selected && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-[16px] font-bold text-[#142B4A]">
                Individual Prediction Explanation
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All factors below are computed directly from trained model weights and tree splits.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="xai-customer-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Select Customer:
              </label>
              <select
                id="xai-customer-select"
                value={selected.customer.id}
                onChange={(e) => onSelectCustomer(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md text-xs font-semibold text-[#142B4A] bg-white focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              >
                {enrichedCustomers.map(({ customer, prediction }) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.accountNumber} — {customer.name} ({prediction.riskCategory})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-md px-4 py-3">
            <div className="text-sm text-[#0F1F33]">
              <strong>{selected.customer.name}</strong> · Ensemble default probability:{' '}
              <span className="font-mono font-bold tabular-nums">
                {formatPercent(selected.prediction.ensembleProbability * 100, 1)}
              </span>
              <div className="text-xs text-slate-600 mt-1">{selected.prediction.summaryText}</div>
            </div>
            <RiskIndicator risk={selected.prediction.riskCategory} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <h3 className="text-sm font-bold text-[#142B4A] mb-1">
                Logistic Regression Log-Odds Contributions
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Negative values (green) lower predicted default probability; positive values (red) raise it.
              </p>
              <ContributionChart contributions={selected.prediction.logisticRegression.contributions} height={290} />
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-4 content-start">
              <div className="border border-slate-200 rounded-md p-4">
                <h4 className="text-xs font-bold text-[#B91C1C] mb-2">
                  Factors Increasing Default Risk
                </h4>
                {selected.prediction.factorsIncreasingRisk.length ? (
                  <ul className="space-y-2 text-xs">
                    {selected.prediction.factorsIncreasingRisk.slice(0, 4).map((f) => (
                      <li key={f.featureKey} className="flex items-start justify-between gap-3">
                        <span className="text-slate-700">
                          <strong>{f.label}</strong> ({f.formattedValue})
                        </span>
                        <span className="font-mono font-semibold text-[#B91C1C] shrink-0">
                          +{f.contribution.toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">No features pushed risk above baseline.</p>
                )}
              </div>

              <div className="border border-slate-200 rounded-md p-4">
                <h4 className="text-xs font-bold text-[#15803D] mb-2">
                  Factors Reducing Default Risk
                </h4>
                {selected.prediction.factorsReducingRisk.length ? (
                  <ul className="space-y-2 text-xs">
                    {selected.prediction.factorsReducingRisk.slice(0, 4).map((f) => (
                      <li key={f.featureKey} className="flex items-start justify-between gap-3">
                        <span className="text-slate-700">
                          <strong>{f.label}</strong> ({f.formattedValue})
                        </span>
                        <span className="font-mono font-semibold text-[#15803D] shrink-0">
                          {f.contribution.toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">No features pushed risk below baseline.</p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-[#142B4A] mb-1">
              CART Decision Tree Path for {selected.customer.name}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Actual split sequence followed through the trained decision tree (max depth {pipeline.config.dtMaxDepth}).
            </p>
            <DecisionPathView prediction={selected.prediction.decisionTree} />
          </div>
        </section>
      )}

      {/* Global Model Explainability Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Global Gini Feature Importance */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Global Feature Importance (Gini)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Random Forest vs single Decision Tree normalized impurity reduction (%)
          </p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={globalImpData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={132} tick={{ fontSize: 11.5, fill: '#0F1F33' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown) => `${v}%`}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="randomForestGini" name="Random Forest" fill="#142B4A" radius={[0, 3, 3, 0]} barSize={10} />
                <Bar dataKey="decisionTreeGini" name="Decision Tree" fill="#3267A8" radius={[0, 3, 3, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Standardized Logistic Regression Coefficients */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Logistic Regression Coefficients (Standardized)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Learned weight per +1 standard deviation change in each feature
          </p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={globalImpData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={132} tick={{ fontSize: 11.5, fill: '#0F1F33' }} axisLine={false} tickLine={false} />
                <ReferenceLine x={0} stroke="#475569" strokeWidth={1.2} />
                <Tooltip
                  formatter={(v: unknown) => [Number(v).toFixed(3), 'Weight (β)']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Bar dataKey="logisticCoef" radius={[3, 3, 3, 3]} barSize={16}>
                  {globalImpData.map((d, i) => (
                    <Cell
                      key={i}
                      fill={d.logisticCoef >= 0 ? '#B91C1C' : '#15803D'}
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Permutation Feature Importance */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <h2 className="text-[16px] font-bold text-[#142B4A]">
          Permutation Feature Importance (Held-Out Test Set)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Measured drop in Random Forest accuracy (percentage points) when each feature column is randomly shuffled across the {pipeline.datasetSummary.testRecords} held-out test records.
        </p>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={globalImpData} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11.5, fill: '#334155' }} axisLine={false} tickLine={false} />
              <YAxis unit=" pp" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={48} />
              <Tooltip
                formatter={(v: unknown) => [`-${v} pp accuracy drop`, 'Permutation Impact']}
                contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
              />
              <Bar dataKey="permutationDrop" fill="#3267A8" radius={[4, 4, 0, 0]} barSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
