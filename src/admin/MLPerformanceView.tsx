import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TrainedMLPipeline } from '../ml/trainModels';
import type { ConfusionMatrix, ModelEvaluationMetrics, TrainingConfig } from '../types';
import { formatPercent } from '../utils/formatters';

interface MLPerformanceViewProps {
  pipeline: TrainedMLPipeline;
  onRetrain: (config: TrainingConfig) => void;
}

export function MLPerformanceView({ pipeline, onRetrain }: MLPerformanceViewProps) {
  const [seed, setSeed] = useState(pipeline.config.seed);
  const [datasetSize, setDatasetSize] = useState(pipeline.config.datasetSize);
  const [testSplitRatio, setTestSplitRatio] = useState(pipeline.config.testSplitRatio);
  const [dtMaxDepth, setDtMaxDepth] = useState(pipeline.config.dtMaxDepth);
  const [rfNumTrees, setRfNumTrees] = useState(pipeline.config.rfNumTrees);
  const [lrEpochs, setLrEpochs] = useState(pipeline.config.lrEpochs);
  const [isRetraining, setIsRetraining] = useState(false);

  const models: ModelEvaluationMetrics[] = [
    pipeline.metrics.logisticRegression,
    pipeline.metrics.decisionTree,
    pipeline.metrics.randomForest,
  ];

  const handleRetrain = () => {
    setIsRetraining(true);
    setTimeout(() => {
      onRetrain({
        ...pipeline.config,
        seed: Number(seed) || 42,
        datasetSize: Math.min(3000, Math.max(400, Number(datasetSize) || 1200)),
        testSplitRatio: Math.min(0.4, Math.max(0.15, Number(testSplitRatio) || 0.25)),
        dtMaxDepth: Math.min(9, Math.max(2, Number(dtMaxDepth) || 5)),
        rfNumTrees: Math.min(50, Math.max(5, Number(rfNumTrees) || 25)),
        lrEpochs: Math.min(600, Math.max(100, Number(lrEpochs) || 350)),
      });
      setIsRetraining(false);
    }, 30);
  };

  // Build unified ROC grid across FPR samples for Recharts overlay
  const fprGrid = Array.from({ length: 21 }, (_, i) => Number((i * 0.05).toFixed(2)));
  const interpolateTpr = (curve: { fpr: number; tpr: number }[], targetFpr: number) => {
    let best = 0;
    for (const pt of curve) {
      if (pt.fpr <= targetFpr + 0.001) {
        best = Math.max(best, pt.tpr);
      }
    }
    return Number(best.toFixed(3));
  };

  const rocData = fprGrid.map((fpr) => ({
    fpr,
    baseline: fpr,
    lr: interpolateTpr(pipeline.metrics.logisticRegression.rocCurve, fpr),
    dt: interpolateTpr(pipeline.metrics.decisionTree.rocCurve, fpr),
    rf: interpolateTpr(pipeline.metrics.randomForest.rocCurve, fpr),
  }));

  const lossData = pipeline.logisticModel.lossHistory.map((loss, idx) => ({
    step: `S${idx + 1}`,
    loss,
  }));

  return (
    <div className="space-y-6">
      {/* Dataset & Preprocessing Summary */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              Live Model Training & Preprocessing Controls
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Trained strictly in the browser on reproducible synthetic Indian lending data using median imputation, z-score standardization (fit on train split only), and stratified hold-out evaluation.
            </p>
          </div>
          <button
            type="button"
            disabled={isRetraining}
            onClick={handleRetrain}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1C3A63] disabled:opacity-60 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetraining ? 'animate-spin' : ''}`} />
            <span>{isRetraining ? 'Training...' : 'Retrain All 3 Models'}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">Random Seed</label>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Dataset Size</label>
            <input
              type="number"
              min={400}
              max={3000}
              step={100}
              value={datasetSize}
              onChange={(e) => setDatasetSize(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Test Split</label>
            <input
              type="number"
              min={0.15}
              max={0.4}
              step={0.05}
              value={testSplitRatio}
              onChange={(e) => setTestSplitRatio(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">DT Max Depth</label>
            <input
              type="number"
              min={2}
              max={9}
              value={dtMaxDepth}
              onChange={(e) => setDtMaxDepth(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">RF Trees</label>
            <input
              type="number"
              min={5}
              max={50}
              value={rfNumTrees}
              onChange={(e) => setRfNumTrees(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">LR Epochs</label>
            <input
              type="number"
              min={100}
              max={600}
              step={50}
              value={lrEpochs}
              onChange={(e) => setLrEpochs(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 tabular-nums">
          <span>Total records: <strong className="font-mono text-[#0F1F33]">{pipeline.datasetSummary.totalRecords}</strong></span>
          <span>Train split: <strong className="font-mono text-[#0F1F33]">{pipeline.datasetSummary.trainRecords}</strong></span>
          <span>Held-out test split: <strong className="font-mono text-[#0F1F33]">{pipeline.datasetSummary.testRecords}</strong></span>
          <span>Default rate: <strong className="font-mono text-[#0F1F33]">{formatPercent(pipeline.datasetSummary.defaultRateOverall * 100, 1)}</strong></span>
          <span>Missing values imputed: <strong className="font-mono text-[#0F1F33]">{pipeline.datasetSummary.missingImputedCount}</strong></span>
        </div>
      </div>

      {/* Metrics Comparison Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Held-Out Test Set Evaluation Metrics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real scores calculated dynamically against unseen test records (classification threshold = 0.50). Never fabricated.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="text-left font-semibold px-5 py-3">Algorithm</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
                <th className="text-right font-semibold px-4 py-3">Accuracy</th>
                <th className="text-right font-semibold px-4 py-3">Precision</th>
                <th className="text-right font-semibold px-4 py-3">Recall</th>
                <th className="text-right font-semibold px-4 py-3">F1 Score</th>
                <th className="text-right font-semibold px-4 py-3">ROC AUC</th>
                <th className="text-right font-semibold px-5 py-3">Train Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m) => (
                <tr key={m.modelName} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-semibold text-[#142B4A]">{m.modelName}</td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[#15803D]">
                    {m.trained ? `Trained (n=${m.testSampleCount})` : 'Not trained'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums">
                    {formatPercent(m.accuracy * 100, 1)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {formatPercent(m.precision * 100, 1)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {formatPercent(m.recall * 100, 1)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {formatPercent(m.f1Score * 100, 1)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#3267A8] tabular-nums">
                    {m.auc.toFixed(3)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {m.trainingTimeMs.toFixed(1)} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confusion Matrices Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {models.map((m) => (
          <ConfusionMatrixCard key={m.modelName} title={m.modelName} cm={m.confusionMatrix} />
        ))}
      </div>

      {/* ROC Curve + LR Loss Convergence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">ROC Curve Comparison</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            True Positive Rate vs False Positive Rate across probability thresholds
          </p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rocData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="fpr"
                  type="number"
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#64748B' }}
                />
                <YAxis
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  width={36}
                />
                <Tooltip contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="linear" dataKey="baseline" name="Random (0.50)" stroke="#94A3B8" strokeDasharray="4 4" dot={false} strokeWidth={1.2} />
                <Line type="monotone" dataKey="rf" name={`Random Forest (${pipeline.metrics.randomForest.auc.toFixed(2)})`} stroke="#142B4A" dot={false} strokeWidth={2.2} />
                <Line type="monotone" dataKey="lr" name={`Logistic Reg. (${pipeline.metrics.logisticRegression.auc.toFixed(2)})`} stroke="#3267A8" dot={false} strokeWidth={2.2} />
                <Line type="monotone" dataKey="dt" name={`Decision Tree (${pipeline.metrics.decisionTree.auc.toFixed(2)})`} stroke="#B45309" dot={false} strokeWidth={1.8} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Logistic Regression Log-Loss Convergence
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Regularized binary cross-entropy loss across {pipeline.config.lrEpochs} training epochs
          </p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lossData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="step" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={42} />
                <Tooltip
                  formatter={(v: unknown) => [Number(v).toFixed(4), 'Log-Loss']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="loss" stroke="#3267A8" strokeWidth={2.2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}

function ConfusionMatrixCard({ title, cm }: { title: string; cm: ConfusionMatrix }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <h3 className="text-sm font-bold text-[#142B4A] mb-3">{title} — Confusion Matrix</h3>
      <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
        <div />
        <div className="font-semibold text-slate-500 pb-1">Pred: Repaid</div>
        <div className="font-semibold text-slate-500 pb-1">Pred: Default</div>

        <div className="flex items-center justify-end pr-2 font-semibold text-slate-500">Actual: Repaid</div>
        <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded p-3">
          <div className="font-mono font-bold text-lg text-[#15803D] tabular-nums">{cm.tn}</div>
          <div className="text-[10px] text-slate-600">True Neg (TN)</div>
        </div>
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded p-3">
          <div className="font-mono font-bold text-lg text-[#B45309] tabular-nums">{cm.fp}</div>
          <div className="text-[10px] text-slate-600">False Pos (FP)</div>
        </div>

        <div className="flex items-center justify-end pr-2 font-semibold text-slate-500">Actual: Default</div>
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded p-3">
          <div className="font-mono font-bold text-lg text-[#B91C1C] tabular-nums">{cm.fn}</div>
          <div className="text-[10px] text-slate-600">False Neg (FN)</div>
        </div>
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded p-3">
          <div className="font-mono font-bold text-lg text-[#142B4A] tabular-nums">{cm.tp}</div>
          <div className="text-[10px] text-slate-600">True Pos (TP)</div>
        </div>
      </div>
    </div>
  );
}
