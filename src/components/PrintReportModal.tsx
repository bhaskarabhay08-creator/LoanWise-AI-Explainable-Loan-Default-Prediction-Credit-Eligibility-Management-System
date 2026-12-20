import { Printer, X } from 'lucide-react';
import type { ComprehensivePrediction, CustomerSegmentName, EmploymentType, RepaymentHistoryLevel } from '../types';
import { formatINR, formatPercent, formatShortDate } from '../utils/formatters';
import { DecisionPathView } from './DecisionPathView';
import { RiskIndicator } from './RiskBadge';

export interface PrintableReportData {
  title?: string;
  customerName: string;
  accountNumber: string;
  assessedAt: string;
  reviewedBy: string;
  segment: CustomerSegmentName;
  input: {
    age: number;
    employmentType: EmploymentType;
    employmentYears: number;
    annualIncome: number;
    monthlyIncome: number;
    existingLoanAmount: number;
    existingMonthlyEMI: number;
    requestedLoanAmount: number;
    requestedTenureYears: number;
    creditScore: number;
    repaymentHistory: RepaymentHistoryLevel;
  };
  prediction: ComprehensivePrediction;
  notes?: string;
}

export function PrintReportModal({
  report,
  onClose,
}: {
  report: PrintableReportData;
  onClose: () => void;
}) {
  const { prediction, input } = report;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1B30]/60 p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-[820px] max-h-[90vh] overflow-y-auto shadow-xl print:max-h-none print:shadow-none print:border-0">
        {/* Modal controls */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4 no-print">
          <h2 className="text-base font-bold text-[#142B4A]">
            Print-Friendly Loan Assessment Report
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1C3A63] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report preview"
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-[#3267A8] tracking-wide">
                LoanWise AI · Decision Support Report
              </div>
              <h3 className="text-2xl font-bold text-[#142B4A] mt-1">
                {report.title ?? 'Credit Risk & Loan Eligibility Assessment'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Account {report.accountNumber} · Assessed {formatShortDate(report.assessedAt)} · Reviewed by {report.reviewedBy}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Ensemble Classification</div>
              <div className="mt-1">
                <RiskIndicator risk={prediction.riskCategory} />
              </div>
              <div className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                Default Probability: {formatPercent(prediction.ensembleProbability * 100, 1)}
              </div>
            </div>
          </div>

          {/* Applicant & Financial Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-bold text-[#142B4A] mb-3">Applicant Profile</h4>
              <dl className="space-y-1.5 text-sm">
                {[
                  ['Customer Name', report.customerName],
                  ['Demo Account No.', report.accountNumber],
                  ['Age', `${input.age} years`],
                  ['Employment Type', input.employmentType],
                  ['Employment Duration', `${input.employmentYears} years`],
                  ['Demo Segment', `${report.segment} (Project-defined)`],
                  ['Repayment History', input.repaymentHistory],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-medium text-[#0F1F33] text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#142B4A] mb-3">Financial Snapshot</h4>
              <dl className="space-y-1.5 text-sm">
                {[
                  ['Annual Income', formatINR(input.annualIncome)],
                  ['Monthly Income', formatINR(input.monthlyIncome)],
                  ['Existing Loan Amount', formatINR(input.existingLoanAmount)],
                  ['Existing Monthly EMI', formatINR(input.existingMonthlyEMI)],
                  ['Requested Loan Amount', formatINR(input.requestedLoanAmount)],
                  ['Requested Tenure', `${input.requestedTenureYears} years`],
                  ['Synthetic Credit Score', `${input.creditScore} / 900`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-1 border-b border-slate-100">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-mono font-medium text-[#0F1F33] tabular-nums text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Model Predictions Table */}
          <div>
            <h4 className="text-sm font-bold text-[#142B4A] mb-3">Model Output Comparison</h4>
            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Algorithm</th>
                    <th className="text-right font-semibold px-4 py-2.5">Default Probability</th>
                    <th className="text-left font-semibold px-4 py-2.5">Classification</th>
                    <th className="text-left font-semibold px-4 py-2.5">Key Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Logistic Regression</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPercent(prediction.logisticRegression.probability * 100, 1)}
                    </td>
                    <td className="px-4 py-2.5">
                      <RiskIndicator risk={prediction.logisticRegression.riskCategory} compact />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 font-mono">
                      Log-odds: {prediction.logisticRegression.logOdds.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Decision Tree (CART)</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPercent(prediction.decisionTree.probability * 100, 1)}
                    </td>
                    <td className="px-4 py-2.5">
                      <RiskIndicator risk={prediction.decisionTree.riskCategory} compact />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      Leaf depth {prediction.decisionTree.path.length} (n={prediction.decisionTree.leafSamples})
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Random Forest</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPercent(prediction.randomForest.probability * 100, 1)}
                    </td>
                    <td className="px-4 py-2.5">
                      <RiskIndicator risk={prediction.randomForest.riskCategory} compact />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 font-mono">
                      {prediction.randomForest.treeVotesDefault}/{prediction.randomForest.totalTrees} trees predict default
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Eligibility Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <h4 className="text-sm font-bold text-[#142B4A] mb-2">Indicative Eligibility Estimate</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Est. Max Loan</div>
                <div className="font-mono font-bold text-[#0F1F33] tabular-nums mt-0.5">
                  {formatINR(prediction.eligibility.maxLoanAmount)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Suggested Amount</div>
                <div className="font-mono font-bold text-[#0F1F33] tabular-nums mt-0.5">
                  {formatINR(prediction.eligibility.suggestedLoanAmount)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Indicative Rate</div>
                <div className="font-mono font-bold text-[#0F1F33] tabular-nums mt-0.5">
                  {prediction.eligibility.estimatedInterestRateMin}%–{prediction.eligibility.estimatedInterestRateMax}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Est. Monthly EMI</div>
                <div className="font-mono font-bold text-[#0F1F33] tabular-nums mt-0.5">
                  {formatINR(prediction.eligibility.estimatedMonthlyEMI)}
                </div>
              </div>
            </div>
          </div>

          {/* Explainable AI Factors */}
          <div>
            <h4 className="text-sm font-bold text-[#142B4A] mb-3">
              Explainable AI Summary (Logistic Regression Log-Odds)
            </h4>
            <p className="text-sm text-slate-700 mb-3">{prediction.summaryText}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-3">
                <div className="font-semibold text-[#B91C1C] mb-2">Factors Increasing Risk</div>
                {prediction.factorsIncreasingRisk.length ? (
                  <ul className="space-y-1.5 text-slate-700">
                    {prediction.factorsIncreasingRisk.slice(0, 4).map((f) => (
                      <li key={f.featureKey} className="flex justify-between gap-2">
                        <span>{f.label} ({f.formattedValue})</span>
                        <span className="font-mono font-semibold text-[#B91C1C]">
                          +{f.contribution.toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">None identified above baseline.</p>
                )}
              </div>
              <div className="border border-slate-200 rounded-md p-3">
                <div className="font-semibold text-[#15803D] mb-2">Factors Reducing Risk</div>
                {prediction.factorsReducingRisk.length ? (
                  <ul className="space-y-1.5 text-slate-700">
                    {prediction.factorsReducingRisk.slice(0, 4).map((f) => (
                      <li key={f.featureKey} className="flex justify-between gap-2">
                        <span>{f.label} ({f.formattedValue})</span>
                        <span className="font-mono font-semibold text-[#15803D]">
                          {f.contribution.toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">None identified below baseline.</p>
                )}
              </div>
            </div>
          </div>

          {/* Decision Path */}
          <div>
            <h4 className="text-sm font-bold text-[#142B4A] mb-2">Decision Tree Path Used</h4>
            <DecisionPathView prediction={prediction.decisionTree} />
          </div>

          {report.notes && (
            <div className="border-t border-slate-200 pt-4">
              <h4 className="text-xs font-semibold text-slate-600 mb-1">Reviewer Notes</h4>
              <p className="text-sm text-slate-700">{report.notes}</p>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500 leading-relaxed">
            Disclaimer: This report is generated by LoanWise AI using synthetic data and client-side JavaScript ML models (Logistic Regression, CART Decision Tree, Random Forest) strictly for educational and internship demonstration. Demo credit scores are synthetic and are not official CIBIL or credit bureau scores. This document does not constitute a loan sanction, rejection, or financial advice.
          </div>
        </div>
      </div>
    </div>
  );
}
