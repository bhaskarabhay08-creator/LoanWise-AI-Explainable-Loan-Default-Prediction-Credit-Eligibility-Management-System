import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PrintReportModal, type PrintableReportData } from '../components/PrintReportModal';
import { RiskIndicator } from '../components/RiskBadge';
import type { TrainedMLPipeline } from '../ml/trainModels';
import type {
  ComprehensivePrediction,
  CustomerProfile,
  CustomerSegmentName,
  LoanAssessmentRecord,
  SegmentCriteria,
} from '../types';
import { exportToCSV, formatINR, formatINRCompact, formatPercent, formatShortDate } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
  segment: CustomerSegmentName;
}

interface ReportsAnalyticsProps {
  enrichedCustomers: EnrichedCustomer[];
  assessments: LoanAssessmentRecord[];
  segments: SegmentCriteria[];
  pipeline: TrainedMLPipeline;
  reviewerName: string;
}

type ReportTab = 'risk' | 'applications' | 'segmentation' | 'ml' | 'amounts';

export function ReportsAnalytics({
  enrichedCustomers,
  assessments,
  segments,
  pipeline,
  reviewerName,
}: ReportsAnalyticsProps) {
  const [tab, setTab] = useState<ReportTab>('risk');
  const [printReport, setPrintReport] = useState<PrintableReportData | null>(null);

  const exportRiskCSV = () => {
    exportToCSV(
      'loanwise-customer-risk-report.csv',
      [
        'Account Number',
        'Customer Name',
        'City',
        'Credit Score (Synthetic)',
        'Annual Income (INR)',
        'Requested Loan (INR)',
        'Segment',
        'Default Prob (%)',
        'Risk Category',
      ],
      enrichedCustomers.map(({ customer, prediction, segment }) => [
        customer.accountNumber,
        customer.name,
        customer.city,
        customer.creditScore,
        customer.annualIncome,
        customer.requestedLoanAmount,
        segment,
        (prediction.ensembleProbability * 100).toFixed(2),
        prediction.riskCategory,
      ])
    );
  };

  const exportApplicationsCSV = () => {
    const source = assessments.length
      ? assessments.map((a) => [
          a.id,
          a.accountNumber,
          a.customerName,
          a.inputSnapshot.requestedLoanAmount,
          a.inputSnapshot.requestedTenureYears,
          (a.prediction.ensembleProbability * 100).toFixed(2),
          a.prediction.riskCategory,
          a.status,
          a.reviewedBy,
          formatShortDate(a.createdAt),
        ])
      : enrichedCustomers.map(({ customer, prediction }) => [
          customer.id,
          customer.accountNumber,
          customer.name,
          customer.requestedLoanAmount,
          customer.requestedTenureYears,
          (prediction.ensembleProbability * 100).toFixed(2),
          prediction.riskCategory,
          'Demo Portfolio Record',
          reviewerName,
          formatShortDate(customer.lastAssessedAt),
        ]);

    exportToCSV(
      'loanwise-loan-applications-report.csv',
      [
        'Record ID',
        'Account',
        'Applicant',
        'Requested Loan (INR)',
        'Tenure (Yrs)',
        'Default Prob (%)',
        'Risk Category',
        'Status',
        'Reviewed By',
        'Date',
      ],
      source
    );
  };

  const exportMLCSV = () => {
    const m = [
      pipeline.metrics.logisticRegression,
      pipeline.metrics.decisionTree,
      pipeline.metrics.randomForest,
    ];
    exportToCSV(
      'loanwise-ml-performance-report.csv',
      ['Model', 'Accuracy (%)', 'Precision (%)', 'Recall (%)', 'F1 (%)', 'ROC AUC', 'TP', 'FP', 'TN', 'FN', 'Train Time (ms)'],
      m.map((x) => [
        x.modelName,
        (x.accuracy * 100).toFixed(2),
        (x.precision * 100).toFixed(2),
        (x.recall * 100).toFixed(2),
        (x.f1Score * 100).toFixed(2),
        x.auc.toFixed(4),
        x.confusionMatrix.tp,
        x.confusionMatrix.fp,
        x.confusionMatrix.tn,
        x.confusionMatrix.fn,
        x.trainingTimeMs,
      ])
    );
  };

  const loanAmountChartData = enrichedCustomers.map(({ customer, prediction }) => ({
    name: customer.name.split(' ')[0],
    requested: Math.round(customer.requestedLoanAmount / 100_000 * 10) / 10,
    eligible: Math.round(prediction.eligibility.maxLoanAmount / 100_000 * 10) / 10,
  }));

  const exportCurrentCSV = () => {
    if (tab === 'ml') exportMLCSV();
    else if (tab === 'applications') exportApplicationsCSV();
    else if (tab === 'segmentation') {
      exportToCSV(
        'loanwise-segmentation-report.csv',
        ['Segment', 'Customer Count', 'Avg Credit Score', 'Total Requested Loan (INR)', 'Suggested Tenure (Yrs)'],
        segments.map((s) => {
          const members = enrichedCustomers.filter((e) => e.segment === s.name);
          const avgScore = members.length
            ? Math.round(members.reduce((sum, m) => sum + m.customer.creditScore, 0) / members.length)
            : 0;
          const totalReq = members.reduce((sum, m) => sum + m.customer.requestedLoanAmount, 0);
          return [s.name, members.length, avgScore, totalReq, s.suggestedTenureYears];
        })
      );
    } else exportRiskCSV();
  };

  return (
    <div className="space-y-5">
      {/* Navigation Tabs + Export Action */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'risk', label: 'Customer Risk' },
            { id: 'applications', label: 'Loan Applications' },
            { id: 'segmentation', label: 'Segmentation' },
            { id: 'ml', label: 'ML Performance' },
            { id: 'amounts', label: 'Loan Amount Analysis' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ReportTab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#142B4A] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCurrentCSV}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#3267A8] hover:bg-[#285690] rounded-md cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Report Content */}
      {tab === 'risk' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Account</th>
                  <th className="text-left font-semibold px-4 py-3">Customer</th>
                  <th className="text-right font-semibold px-4 py-3">Credit Score</th>
                  <th className="text-right font-semibold px-4 py-3">Default Prob.</th>
                  <th className="text-left font-semibold px-4 py-3">Risk</th>
                  <th className="text-right font-semibold px-4 py-3">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrichedCustomers.map(({ customer, prediction, segment }) => (
                  <tr key={customer.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{customer.accountNumber}</td>
                    <td className="px-4 py-3 font-medium text-[#142B4A]">{customer.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{customer.creditScore}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatPercent(prediction.ensembleProbability * 100, 1)}
                    </td>
                    <td className="px-4 py-3">
                      <RiskIndicator risk={prediction.riskCategory} compact />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setPrintReport({
                            customerName: customer.name,
                            accountNumber: customer.accountNumber,
                            assessedAt: customer.lastAssessedAt,
                            reviewedBy: reviewerName,
                            segment,
                            input: {
                              age: customer.age,
                              employmentType: customer.employmentType,
                              employmentYears: customer.employmentYears,
                              annualIncome: customer.annualIncome,
                              monthlyIncome: customer.monthlyIncome,
                              existingLoanAmount: customer.existingLoanAmount,
                              existingMonthlyEMI: customer.existingMonthlyEMI,
                              requestedLoanAmount: customer.requestedLoanAmount,
                              requestedTenureYears: customer.requestedTenureYears,
                              creditScore: customer.creditScore,
                              repaymentHistory: customer.repaymentHistory,
                            },
                            prediction,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#3267A8] hover:underline cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'applications' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 text-xs text-slate-600">
            {assessments.length > 0
              ? `Showing ${assessments.length} saved staff loan assessment(s) from LocalStorage.`
              : 'Showing baseline demo portfolio applications. Save a new assessment to append here.'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Account</th>
                  <th className="text-left font-semibold px-4 py-3">Applicant</th>
                  <th className="text-right font-semibold px-4 py-3">Requested Loan</th>
                  <th className="text-right font-semibold px-4 py-3">Est. Eligible</th>
                  <th className="text-left font-semibold px-4 py-3">Risk</th>
                  <th className="text-left font-semibold px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(assessments.length > 0 ? assessments : enrichedCustomers.map((e) => ({
                  id: e.customer.id,
                  accountNumber: e.customer.accountNumber,
                  customerName: e.customer.name,
                  createdAt: e.customer.lastAssessedAt,
                  prediction: e.prediction,
                  inputSnapshot: { requestedLoanAmount: e.customer.requestedLoanAmount },
                }))).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{row.accountNumber}</td>
                    <td className="px-4 py-3 font-medium text-[#142B4A]">{row.customerName}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatINR(row.inputSnapshot.requestedLoanAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatINR(row.prediction.eligibility.maxLoanAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <RiskIndicator risk={row.prediction.riskCategory} compact />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatShortDate(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'segmentation' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">Segment Tier</th>
                  <th className="text-right font-semibold px-4 py-3">Customers</th>
                  <th className="text-right font-semibold px-4 py-3">Avg Credit Score</th>
                  <th className="text-right font-semibold px-4 py-3">Total Requested</th>
                  <th className="text-left font-semibold px-4 py-3">Indicative Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {segments.map((s) => {
                  const members = enrichedCustomers.filter((e) => e.segment === s.name);
                  const avgScore = members.length
                    ? Math.round(members.reduce((sum, m) => sum + m.customer.creditScore, 0) / members.length)
                    : 0;
                  const totalReq = members.reduce((sum, m) => sum + m.customer.requestedLoanAmount, 0);
                  return (
                    <tr key={s.name} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-semibold text-[#142B4A]">{s.name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{members.length}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{avgScore}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINRCompact(totalReq)}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-600">
                        {formatINRCompact(s.suggestedLoanMin)} – {formatINRCompact(s.suggestedLoanMax)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'ml' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">Model</th>
                  <th className="text-right font-semibold px-4 py-3">Accuracy</th>
                  <th className="text-right font-semibold px-4 py-3">Precision</th>
                  <th className="text-right font-semibold px-4 py-3">Recall</th>
                  <th className="text-right font-semibold px-4 py-3">F1</th>
                  <th className="text-right font-semibold px-4 py-3">AUC</th>
                  <th className="text-right font-semibold px-5 py-3">TP / FP / TN / FN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  pipeline.metrics.logisticRegression,
                  pipeline.metrics.decisionTree,
                  pipeline.metrics.randomForest,
                ].map((m) => (
                  <tr key={m.modelName} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-[#142B4A]">{m.modelName}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{formatPercent(m.accuracy * 100, 1)}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{formatPercent(m.precision * 100, 1)}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{formatPercent(m.recall * 100, 1)}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{formatPercent(m.f1Score * 100, 1)}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{m.auc.toFixed(3)}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {m.confusionMatrix.tp} / {m.confusionMatrix.fp} / {m.confusionMatrix.tn} / {m.confusionMatrix.fn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'amounts' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Requested vs Estimated Eligible Loan Amount (₹ Lakhs)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Identifying applicants whose requests exceed their indicative DTI- and ML-adjusted capacity.
          </p>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={loanAmountChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis unit="L" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  formatter={(v: unknown) => `₹${v} Lakhs`}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Bar dataKey="requested" name="Requested (₹L)" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="eligible" name="Est. Eligible (₹L)" fill="#142B4A" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {printReport && (
        <PrintReportModal report={printReport} onClose={() => setPrintReport(null)} />
      )}
    </div>
  );
}
