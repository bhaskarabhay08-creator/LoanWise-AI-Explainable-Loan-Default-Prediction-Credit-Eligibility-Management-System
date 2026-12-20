import { Info, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiskIndicator } from '../components/RiskBadge';
import { DEFAULT_SEGMENT_CRITERIA } from '../data/defaultConfig';
import type { CustomerProfile, CustomerSegmentName, SegmentCriteria } from '../types';
import { formatINRCompact } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  segment: CustomerSegmentName;
}

interface CustomerSegmentationProps {
  enrichedCustomers: EnrichedCustomer[];
  segments: SegmentCriteria[];
  onUpdateSegments: (next: SegmentCriteria[]) => void;
}

export function CustomerSegmentation({
  enrichedCustomers,
  segments,
  onUpdateSegments,
}: CustomerSegmentationProps) {
  const distribution = segments.map((seg) => {
    const members = enrichedCustomers.filter((e) => e.segment === seg.name);
    const avgScore = members.length
      ? Math.round(
          members.reduce((s, m) => s + m.customer.creditScore, 0) / members.length
        )
      : 0;
    return {
      name: seg.name,
      count: members.length,
      avgScore,
      color: seg.color,
    };
  });

  const updateField = (
    name: CustomerSegmentName,
    field: keyof SegmentCriteria,
    value: number
  ) => {
    onUpdateSegments(
      segments.map((s) => (s.name === name ? { ...s, [field]: value } : s))
    );
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer Notice */}
      <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-4 py-3 flex items-start gap-3 text-xs text-slate-600">
        <Info className="w-4 h-4 text-[#3267A8] shrink-0 mt-0.5" />
        <span>
          <strong>Illustrative Project Segments:</strong> Silver, Gold, Platinum, and Diamond are configurable demonstration categories created for LoanWise AI and are <strong>not</strong> official Reserve Bank of India (RBI) or Indian commercial bank tier classifications.
        </span>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">Segment Share</h2>
          <p className="text-xs text-slate-500 mt-0.5">Live reclassification based on rules below</p>
          <div className="h-[240px] mt-2 flex items-center">
            <div className="flex-1 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={2}
                  >
                    {distribution.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: unknown) => [`${v} customers`, 'Count']}
                    contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2.5 pr-2 text-xs shrink-0">
              {distribution.map((d) => (
                <div key={d.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                  <span className="font-medium text-[#0F1F33] w-16">{d.name}</span>
                  <span className="font-mono text-slate-600 tabular-nums">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-[#142B4A]">
            Average Credit Score by Segment
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Comparing synthetic mean score across active customer tiers
          </p>
          <div className="h-[225px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 900]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={38} />
                <Tooltip
                  formatter={(v: unknown) => [`${v} / 900`, 'Avg. Score']}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
                <Bar dataKey="avgScore" radius={[4, 4, 0, 0]} barSize={46}>
                  {distribution.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Configurable Criteria Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              Configurable Segment Eligibility Criteria
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust thresholds to instantly re-segment the customer portfolio (saved in LocalStorage).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSegments(DEFAULT_SEGMENT_CRITERIA)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-white rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {segments.map((seg) => {
            const count = enrichedCustomers.filter((e) => e.segment === seg.name).length;
            return (
              <div
                key={seg.name}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <h3 className="text-base font-bold text-[#142B4A]">{seg.name} Tier</h3>
                      <span className="text-xs font-mono text-slate-500">· {count} customers</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{seg.description}</p>
                  </div>
                  <RiskIndicator risk={seg.riskProfile} compact />
                </div>

                {seg.name !== 'Silver' ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-500 mb-1">Min Credit Score</label>
                      <input
                        type="number"
                        min={300}
                        max={880}
                        value={seg.minCreditScore}
                        onChange={(e) =>
                          updateField(seg.name, 'minCreditScore', Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Min Annual Income (₹)</label>
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={seg.minAnnualIncome}
                        onChange={(e) =>
                          updateField(seg.name, 'minAnnualIncome', Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Min Repayment Score</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={seg.minRepaymentScore}
                        onChange={(e) =>
                          updateField(seg.name, 'minRepaymentScore', Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Max DTI (%)</label>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={seg.maxDtiPercent}
                        onChange={(e) =>
                          updateField(seg.name, 'maxDtiPercent', Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                    Default catch-all tier for applicants who do not meet Gold, Platinum, or Diamond minimum criteria.
                  </p>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-xs text-slate-600">
                  <span>
                    Suggested range:{' '}
                    <strong className="font-mono text-[#0F1F33]">
                      {formatINRCompact(seg.suggestedLoanMin)} – {formatINRCompact(seg.suggestedLoanMax)}
                    </strong>
                  </span>
                  <span>
                    Suggested tenure: <strong className="font-mono text-[#0F1F33]">{seg.suggestedTenureYears} yrs</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
