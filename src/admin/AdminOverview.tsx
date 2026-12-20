import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MetricCard } from '../components/MetricCard';
import { RiskIndicator } from '../components/RiskBadge';
import { HISTORICAL_MONTHLY_TRENDS } from '../data/demoCustomers';
import type {
  ComprehensivePrediction,
  CustomerProfile,
  CustomerSegmentName,
  LoanAssessmentRecord,
  SegmentCriteria,
} from '../types';
import { formatINRCompact, formatPercent, formatShortDate } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
  segment: CustomerSegmentName;
}

interface AdminOverviewProps {
  enrichedCustomers: EnrichedCustomer[];
  assessments: LoanAssessmentRecord[];
  segments: SegmentCriteria[];
  onNavigate: (tab: string) => void;
  onInspectCustomer: (customerId: string) => void;
}

export function AdminOverview({
  enrichedCustomers,
  assessments,
  segments,
  onNavigate,
  onInspectCustomer,
}: AdminOverviewProps) {
  const totalCustomers = enrichedCustomers.length;
  const totalApplications = Math.max(assessments.length, totalCustomers);

  const lowRiskCount = enrichedCustomers.filter(
    (e) => e.prediction.riskCategory === 'Low Risk'
  ).length;
  const mediumRiskCount = enrichedCustomers.filter(
    (e) => e.prediction.riskCategory === 'Medium Risk'
  ).length;
  const highRiskCount = enrichedCustomers.filter(
    (e) => e.prediction.riskCategory === 'High Risk'
  ).length;

  const totalRequested = enrichedCustomers.reduce(
    (sum, e) => sum + e.customer.requestedLoanAmount,
    0
  );
  const avgCreditScore = totalCustomers
    ? Math.round(
        enrichedCustomers.reduce((sum, e) => sum + e.customer.creditScore, 0) /
          totalCustomers
      )
    : 0;

  const riskPieData = [
    { name: 'Low Risk', value: lowRiskCount, color: '#15803D' },
    { name: 'Medium Risk', value: mediumRiskCount, color: '#B45309' },
    { name: 'High Risk', value: highRiskCount, color: '#B91C1C' },
  ];

  // Segment distribution
  const segmentData = segments.map((seg) => ({
    name: seg.name,
    value: enrichedCustomers.filter((e) => e.segment === seg.name).length,
    color: seg.color,
  }));

  // Income distribution buckets (INR Lakhs)
  const incomeBuckets = [
    { range: '< ₹5L', count: 0 },
    { range: '₹5–10L', count: 0 },
    { range: '₹10–15L', count: 0 },
    { range: '₹15–20L', count: 0 },
    { range: '> ₹20L', count: 0 },
  ];
  enrichedCustomers.forEach(({ customer }) => {
    const lakhs = customer.annualIncome / 100_000;
    if (lakhs < 5) incomeBuckets[0].count++;
    else if (lakhs < 10) incomeBuckets[1].count++;
    else if (lakhs < 15) incomeBuckets[2].count++;
    else if (lakhs < 20) incomeBuckets[3].count++;
    else incomeBuckets[4].count++;
  });

  const recentRows = assessments.length > 0
    ? assessments.slice(0, 6).map((a) => ({
        id: a.id,
        customerId: a.customerId,
        accountNumber: a.accountNumber,
        name: a.customerName,
        requested: a.inputSnapshot.requestedLoanAmount,
        creditScore: a.inputSnapshot.creditScore,
        prob: a.prediction.ensembleProbability,
        risk: a.prediction.riskCategory,
        segment: a.segment,
        date: a.createdAt,
      }))
    : enrichedCustomers.slice(0, 6).map((e) => ({
        id: e.customer.id,
        customerId: e.customer.id,
        accountNumber: e.customer.accountNumber,
        name: e.customer.name,
        requested: e.customer.requestedLoanAmount,
        creditScore: e.customer.creditScore,
        prob: e.prediction.ensembleProbability,
        risk: e.prediction.riskCategory,
        segment: e.segment,
        date: e.customer.lastAssessedAt,
      }));

  return (
    <div className="space-y-6">
      {/* Primary KPI Row (4 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="Total Customers"
          value={String(totalCustomers)}
          subtext={`${totalApplications} total assessments`}
          icon={Users}
          iconBg="bg-[#142B4A]/10"
          iconColor="text-[#142B4A]"
          sparkData={[42, 48, 55, 58, 67, 74, 82]}
          sparkColor="#3267A8"
        />
        <MetricCard
          label="Low Risk Applications"
          value={String(lowRiskCount)}
          subtext={`${formatPercent((lowRiskCount / Math.max(1, totalCustomers)) * 100, 0)} of portfolio`}
          icon={CheckCircle2}
          iconBg="bg-[#15803D]/10"
          iconColor="text-[#15803D]"
          sparkData={[24, 29, 34, 36, 42, 49, 54]}
          sparkColor="#15803D"
        />
        <MetricCard
          label="High Risk Applications"
          value={String(highRiskCount)}
          subtext={`${formatPercent((highRiskCount / Math.max(1, totalCustomers)) * 100, 0)} require review`}
          icon={ShieldAlert}
          iconBg="bg-[#B91C1C]/10"
          iconColor="text-[#B91C1C]"
          sparkData={[6, 6, 7, 7, 8, 8, 9]}
          sparkColor="#B91C1C"
        />
        <MetricCard
          label="Avg. Credit Score"
          value={`${avgCreditScore} / 900`}
          subtext="Synthetic portfolio average"
          icon={ShieldCheck}
          iconBg="bg-[#3267A8]/10"
          iconColor="text-[#3267A8]"
          sparkData={[692, 698, 704, 708, 712, 716, avgCreditScore]}
          sparkColor="#3267A8"
        />
      </div>

      {/* Secondary KPI Strip (3 cards completing all 7 required metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="Total Applications"
          value={String(totalApplications)}
          subtext="Saved in LocalStorage demo ledger"
          icon={ClipboardList}
          iconBg="bg-slate-100"
          iconColor="text-[#142B4A]"
        />
        <MetricCard
          label="Medium Risk Applications"
          value={String(mediumRiskCount)}
          subtext="Standard analyst review queue"
          icon={AlertTriangle}
          iconBg="bg-[#B45309]/10"
          iconColor="text-[#B45309]"
        />
        <MetricCard
          label="Total Requested Loan Amount"
          value={formatINRCompact(totalRequested)}
          subtext="Across active portfolio"
          icon={Banknote}
          iconBg="bg-[#3267A8]/10"
          iconColor="text-[#3267A8]"
        />
      </div>

      {/* Charts Row 1: Trend + Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[16px] font-bold text-[#142B4A]">
                Loan Application Trends (2026)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly synthetic intake broken down by ML default risk category
              </p>
            </div>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={HISTORICAL_MONTHLY_TRENDS}
                margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="lowRisk" name="Low Risk" stroke="#15803D" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="mediumRisk" name="Medium Risk" stroke="#B45309" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="highRisk" name="High Risk" stroke="#B91C1C" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col">
          <h2 className="text-[16px] font-bold text-[#142B4A]">Risk Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5">Live ensemble model classification</p>
          <div className="flex-1 min-h-[240px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {riskPieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: unknown) => [`${v} applicants`, 'Count']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2: Income Distribution + Customer Segmentation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">Annual Income Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Portfolio headcount across Indian Rupee income brackets
          </p>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeBuckets} margin={{ top: 6, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  formatter={(v: unknown) => [`${v} customers`, 'Count']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#3267A8" radius={[4, 4, 0, 0]} barSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-[#142B4A]">Customer Segments</h2>
              <p className="text-xs text-slate-500 mt-0.5">Project-defined illustrative tiers</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('segmentation')}
              className="text-xs font-semibold text-[#3267A8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Configure
            </button>
          </div>

          <div className="mt-3 flex-1 flex flex-col sm:flex-row items-center gap-4 min-h-[210px]">
            <div className="w-[170px] h-[170px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segmentData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {segmentData.map((s, idx) => (
                      <Cell key={idx} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: unknown) => [`${v} customers`, 'Count']}
                    contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 w-full space-y-2.5 text-sm">
              {segmentData.map((s) => {
                const pct = totalCustomers ? Math.round((s.value / totalCustomers) * 100) : 0;
                return (
                  <div key={s.name} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-medium text-[#0F1F33]">{s.name}</span>
                    </div>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {s.value} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Applications Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">Recent Loan Assessments</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any applicant to inspect their model explanation and decision path
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1C3A63] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            New Loan Assessment
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="text-left font-semibold px-5 py-3">Account</th>
                <th className="text-left font-semibold px-4 py-3">Applicant</th>
                <th className="text-left font-semibold px-4 py-3">Segment</th>
                <th className="text-right font-semibold px-4 py-3">Requested</th>
                <th className="text-right font-semibold px-4 py-3">Credit Score</th>
                <th className="text-right font-semibold px-4 py-3">Default Prob.</th>
                <th className="text-left font-semibold px-4 py-3">Risk Level</th>
                <th className="text-right font-semibold px-5 py-3">Assessed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onInspectCustomer(row.customerId)}
                  className="hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {row.accountNumber}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#142B4A] whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {row.segment}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatINRCompact(row.requested)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {row.creditScore}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatPercent(row.prob * 100, 1)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <RiskIndicator risk={row.risk} compact />
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatShortDate(row.date)}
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
