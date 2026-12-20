import { ArrowDownRight, GitBranch } from 'lucide-react';
import type { DecisionTreePrediction } from '../types';
import { RiskIndicator } from './RiskBadge';

export function DecisionPathView({ prediction }: { prediction: DecisionTreePrediction }) {
  if (!prediction.path.length) {
    return (
      <p className="text-sm text-slate-500 py-4">
        No decision path available. Ensure the Decision Tree model is trained.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {prediction.path.map((step, index) => (
        <div
          key={step.nodeId}
          className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-b-0"
        >
          <div className="w-6 h-6 rounded-md bg-slate-100 text-[#142B4A] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
            {index + 1}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div className="text-sm text-[#0F1F33]">
                <span className="font-semibold">{step.featureLabel}</span>{' '}
                <span className="font-mono text-xs text-slate-600">
                  ({step.formattedActual})
                </span>{' '}
                <span className="text-slate-600">is</span>{' '}
                <span className="font-mono text-xs font-semibold text-[#142B4A]">
                  {step.operator} {step.formattedThreshold}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-500 whitespace-nowrap tabular-nums">
                Branch default rate: {(step.defaultRateAtNode * 100).toFixed(1)}% · n={step.samplesAtNode}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <GitBranch className="w-3.5 h-3.5 text-[#3267A8]" />
              <span>
                Followed {step.wentLeft ? 'left (lower/equal)' : 'right (higher)'} child branch · Node Gini impurity {step.gini}
              </span>
            </div>
          </div>
        </div>
      ))}

      {/* Leaf conclusion */}
      <div className="flex items-start gap-3 pt-3 mt-1 border-t border-slate-200 bg-slate-50 rounded-md px-3 py-2.5">
        <ArrowDownRight className="w-4 h-4 text-[#142B4A] shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-600">
              Terminal Leaf Node Classification
            </div>
            <div className="text-sm text-[#0F1F33] mt-0.5 tabular-nums">
              Default rate <span className="font-mono font-semibold">{(prediction.leafDefaultRate * 100).toFixed(1)}%</span> across{' '}
              <span className="font-mono">{prediction.leafSamples}</span> training samples in this leaf
            </div>
          </div>
          <RiskIndicator risk={prediction.riskCategory} />
        </div>
      </div>
    </div>
  );
}
