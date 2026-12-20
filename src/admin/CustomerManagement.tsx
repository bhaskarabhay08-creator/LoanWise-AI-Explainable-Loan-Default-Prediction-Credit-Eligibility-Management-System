import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { RiskIndicator } from '../components/RiskBadge';
import { INDIAN_CITIES } from '../data/demoCustomers';
import { encodeRepaymentHistory } from '../ml/preprocessing';
import type {
  ComprehensivePrediction,
  CustomerProfile,
  CustomerSegmentName,
  EmploymentType,
  LoanAssessmentRecord,
  RepaymentHistoryLevel,
  RiskCategory,
} from '../types';
import { formatINR, formatINRCompact, formatPercent, formatShortDate } from '../utils/formatters';

interface EnrichedCustomer {
  customer: CustomerProfile;
  prediction: ComprehensivePrediction;
  segment: CustomerSegmentName;
}

interface CustomerManagementProps {
  enrichedCustomers: EnrichedCustomer[];
  assessments: LoanAssessmentRecord[];
  onAddCustomer: (c: CustomerProfile) => void;
  onUpdateCustomer: (c: CustomerProfile) => void;
  onDeleteCustomer: (id: string) => void;
  onExplainCustomer: (id: string) => void;
}

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Salaried - Government',
  'Salaried - Private',
  'Self-Employed Professional',
  'Business Owner',
  'Contract / Freelance',
];

const REPAYMENT_LEVELS: RepaymentHistoryLevel[] = [
  'Excellent',
  'Good',
  'Fair',
  'Poor',
  'Defaulted Previously',
];

export function CustomerManagement({
  enrichedCustomers,
  assessments,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onExplainCustomer,
}: CustomerManagementProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskCategory>('All');
  const [segmentFilter, setSegmentFilter] = useState<'All' | CustomerSegmentName>('All');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerProfile | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCustomers.filter(({ customer, prediction, segment }) => {
      const matchSearch =
        !q ||
        customer.accountNumber.toLowerCase().includes(q) ||
        customer.name.toLowerCase().includes(q) ||
        customer.city.toLowerCase().includes(q);
      const matchRisk = riskFilter === 'All' || prediction.riskCategory === riskFilter;
      const matchSeg = segmentFilter === 'All' || segment === segmentFilter;
      return matchSearch && matchRisk && matchSeg;
    });
  }, [enrichedCustomers, searchQuery, riskFilter, segmentFilter]);

  const selectedEntry = enrichedCustomers.find((e) => e.customer.id === selectedId) ?? null;
  const selectedHistory = selectedEntry
    ? assessments.filter((a) => a.accountNumber === selectedEntry.customer.accountNumber)
    : [];

  const openAdd = () => {
    setEditingCustomer(null);
    setModalMode('add');
  };

  const openEdit = (customer: CustomerProfile) => {
    setEditingCustomer(customer);
    setModalMode('edit');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-[340px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search account no., name, or city..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
            />
          </div>

          {/* Risk Filter Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            {(['All', 'Low Risk', 'Medium Risk', 'High Risk'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter(level)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  riskFilter === level
                    ? 'bg-white text-[#142B4A] shadow-sm'
                    : 'text-slate-600 hover:text-[#142B4A]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value as 'All' | CustomerSegmentName)}
            aria-label="Filter by segment"
            className="px-3 py-2 border border-slate-300 rounded-md text-xs font-medium text-[#0F1F33] bg-white focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
          >
            <option value="All">All Segments</option>
            <option value="Diamond">Diamond</option>
            <option value="Platinum">Platinum</option>
            <option value="Gold">Gold</option>
            <option value="Silver">Silver</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1C3A63] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Customer Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-[#0F1F33] font-mono">{filtered.length}</strong> of{' '}
            <strong className="text-[#0F1F33] font-mono">{enrichedCustomers.length}</strong> customer profiles
          </span>
          <span>Stored locally in browser LocalStorage</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No customers match your search or filter criteria.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setRiskFilter('All');
                setSegmentFilter('All');
              }}
              className="mt-3 text-xs font-semibold text-[#3267A8] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Account</th>
                  <th className="text-left font-semibold px-4 py-3">Customer</th>
                  <th className="text-left font-semibold px-4 py-3">Employment</th>
                  <th className="text-right font-semibold px-4 py-3">Annual Income</th>
                  <th className="text-right font-semibold px-4 py-3">Score</th>
                  <th className="text-left font-semibold px-4 py-3">Segment</th>
                  <th className="text-right font-semibold px-4 py-3">Default Prob.</th>
                  <th className="text-left font-semibold px-4 py-3">Risk</th>
                  <th className="text-right font-semibold px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(({ customer, prediction, segment }) => (
                  <tr key={customer.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {customer.accountNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-[#142B4A]">{customer.name}</div>
                      <div className="text-xs text-slate-500">{customer.city}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {customer.employmentType} · {customer.employmentYears}y
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatINRCompact(customer.annualIncome)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {customer.creditScore}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {segment}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatPercent(prediction.ensembleProbability * 100, 1)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <RiskIndicator risk={prediction.riskCategory} compact />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedId(customer.id)}
                          title="View profile"
                          aria-label={`View ${customer.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#142B4A] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(customer)}
                          title="Edit customer"
                          aria-label={`Edit ${customer.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#3267A8] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomer(customer.id)}
                          title="Delete customer"
                          aria-label={`Delete ${customer.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#B91C1C] hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Customer Profile Drawer / Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1B30]/55 p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-[680px] max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#142B4A]">
                  {selectedEntry.customer.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Account {selectedEntry.customer.accountNumber} · {selectedEntry.segment} Segment · {selectedEntry.customer.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">Current Ensemble Risk Prediction</div>
                  <div className="text-sm font-mono font-semibold text-[#0F1F33] mt-0.5 tabular-nums">
                    Default Probability: {formatPercent(selectedEntry.prediction.ensembleProbability * 100, 1)} · Eligibility: {formatINR(selectedEntry.prediction.eligibility.maxLoanAmount)}
                  </div>
                </div>
                <RiskIndicator risk={selectedEntry.prediction.riskCategory} />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
                {[
                  ['Age', `${selectedEntry.customer.age} years`],
                  ['Employment', `${selectedEntry.customer.employmentType} (${selectedEntry.customer.employmentYears} yrs)`],
                  ['Annual Income', formatINR(selectedEntry.customer.annualIncome)],
                  ['Monthly Income', formatINR(selectedEntry.customer.monthlyIncome)],
                  ['Existing Loan', formatINR(selectedEntry.customer.existingLoanAmount)],
                  ['Existing EMI', formatINR(selectedEntry.customer.existingMonthlyEMI)],
                  ['Requested Loan', formatINR(selectedEntry.customer.requestedLoanAmount)],
                  ['Requested Tenure', `${selectedEntry.customer.requestedTenureYears} years`],
                  ['Credit Score (Synthetic)', `${selectedEntry.customer.creditScore} / 900`],
                  ['Repayment History', selectedEntry.customer.repaymentHistory],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 py-1.5 border-b border-slate-100">
                    <dt className="text-xs text-slate-500">{k}</dt>
                    <dd className="text-[13px] font-medium text-[#0F1F33] text-right tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>

              <div>
                <h4 className="text-sm font-bold text-[#142B4A] mb-2">
                  Loan Assessment History ({selectedHistory.length})
                </h4>
                {selectedHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No saved staff assessments yet for this account. Run one from New Loan Assessment.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {selectedHistory.map((h) => (
                      <div key={h.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs gap-3">
                        <div>
                          <div className="font-medium text-[#0F1F33]">
                            Requested {formatINR(h.inputSnapshot.requestedLoanAmount)} ({h.inputSnapshot.requestedTenureYears} yrs)
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            {formatShortDate(h.createdAt)} · Reviewed by {h.reviewedBy}
                          </div>
                        </div>
                        <RiskIndicator risk={h.prediction.riskCategory} compact />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedEntry.customer.id;
                    setSelectedId(null);
                    onExplainCustomer(id);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1C3A63] rounded-md cursor-pointer"
                >
                  Open Explainable AI View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const c = selectedEntry.customer;
                    setSelectedId(null);
                    openEdit(c);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-[#142B4A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  Edit Customer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalMode && (
        <CustomerFormModal
          mode={modalMode}
          existing={editingCustomer}
          existingAccounts={enrichedCustomers.map((e) => e.customer.accountNumber)}
          onClose={() => setModalMode(null)}
          onSave={(profile) => {
            if (modalMode === 'add') onAddCustomer(profile);
            else onUpdateCustomer(profile);
            setModalMode(null);
          }}
        />
      )}
    </div>
  );
}

function CustomerFormModal({
  mode,
  existing,
  existingAccounts,
  onClose,
  onSave,
}: {
  mode: 'add' | 'edit';
  existing: CustomerProfile | null;
  existingAccounts: string[];
  onClose: () => void;
  onSave: (profile: CustomerProfile) => void;
}) {
  const nextAccount = String(
    Math.max(10010016, ...existingAccounts.map((a) => Number(a) || 10010000)) + 1
  );

  const [accountNumber, setAccountNumber] = useState(existing?.accountNumber ?? nextAccount);
  const [name, setName] = useState(existing?.name ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '+91 98200 00000');
  const [city, setCity] = useState(existing?.city ?? 'Mumbai');
  const [age, setAge] = useState(existing?.age ?? 32);
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    existing?.employmentType ?? 'Salaried - Private'
  );
  const [employmentYears, setEmploymentYears] = useState(existing?.employmentYears ?? 4);
  const [annualIncome, setAnnualIncome] = useState(existing?.annualIncome ?? 960_000);
  const [existingLoanAmount, setExistingLoanAmount] = useState(
    existing?.existingLoanAmount ?? 200_000
  );
  const [existingMonthlyEMI, setExistingMonthlyEMI] = useState(
    existing?.existingMonthlyEMI ?? 12_000
  );
  const [requestedLoanAmount, setRequestedLoanAmount] = useState(
    existing?.requestedLoanAmount ?? 800_000
  );
  const [requestedTenureYears, setRequestedTenureYears] = useState(
    existing?.requestedTenureYears ?? 5
  );
  const [creditScore, setCreditScore] = useState(existing?.creditScore ?? 720);
  const [repaymentHistory, setRepaymentHistory] = useState<RepaymentHistoryLevel>(
    existing?.repaymentHistory ?? 'Good'
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!/^\d{8}$/.test(accountNumber.trim())) {
      setError('Demo account number must be exactly 8 digits.');
      return;
    }
    if (
      mode === 'add' &&
      existingAccounts.includes(accountNumber.trim())
    ) {
      setError(`Account number ${accountNumber} already exists.`);
      return;
    }
    if (creditScore < 300 || creditScore > 900) {
      setError('Credit score must be between 300 and 900.');
      return;
    }

    const repScore = encodeRepaymentHistory(repaymentHistory);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const defaultRepayments = existing?.monthlyRepayments ?? months.map((month, i) => ({
      month,
      status:
        repScore >= 85
          ? ('On Time' as const)
          : repScore >= 60
            ? (i % 5 === 0 ? ('Late (1-15d)' as const) : ('On Time' as const))
            : (i % 3 === 0 ? ('Missed' as const) : ('Late (15-30d)' as const)),
    }));

    onSave({
      id: existing?.id ?? `cust-${accountNumber.trim()}`,
      accountNumber: accountNumber.trim(),
      name: name.trim(),
      email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@example.in`,
      phone: phone.trim(),
      city,
      age: Number(age),
      employmentType,
      employmentYears: Number(employmentYears),
      annualIncome: Number(annualIncome),
      monthlyIncome: Math.round(Number(annualIncome) / 12),
      existingLoanAmount: Number(existingLoanAmount),
      existingMonthlyEMI: Number(existingMonthlyEMI),
      requestedLoanAmount: Number(requestedLoanAmount),
      requestedTenureYears: Number(requestedTenureYears),
      creditScore: Number(creditScore),
      repaymentHistory,
      repaymentHistoryScore: repScore,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      lastAssessedAt: new Date().toISOString(),
      monthlyRepayments: defaultRepayments,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1B30]/55 p-4">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-[660px] max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#142B4A]">
            {mode === 'add' ? 'Add Synthetic Customer Profile' : 'Edit Customer Profile'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Demo Account Number
              </label>
              <input
                type="text"
                maxLength={8}
                disabled={mode === 'edit'}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aditya Verma"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
              <input
                type="number"
                min={21}
                max={70}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email (Demo)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.in"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employment Duration (yrs)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                step={0.5}
                value={employmentYears}
                onChange={(e) => setEmploymentYears(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Income (₹)
              </label>
              <input
                type="number"
                min={120000}
                step={20000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Synthetic Credit Score (300–900)
              </label>
              <input
                type="number"
                min={300}
                max={900}
                value={creditScore}
                onChange={(e) => setCreditScore(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Existing Loan Amount (₹)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={existingLoanAmount}
                onChange={(e) => setExistingLoanAmount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Existing Monthly EMI (₹)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={existingMonthlyEMI}
                onChange={(e) => setExistingMonthlyEMI(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Loan Amount (₹)
              </label>
              <input
                type="number"
                min={50000}
                step={25000}
                value={requestedLoanAmount}
                onChange={(e) => setRequestedLoanAmount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Tenure (yrs)
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={requestedTenureYears}
                onChange={(e) => setRequestedTenureYears(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Previous Repayment History
              </label>
              <select
                value={repaymentHistory}
                onChange={(e) => setRepaymentHistory(e.target.value as RepaymentHistoryLevel)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {REPAYMENT_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1C3A63] rounded-md cursor-pointer"
            >
              {mode === 'add' ? 'Create Customer' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
