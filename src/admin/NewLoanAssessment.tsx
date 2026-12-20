import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { RingGauge } from '../components/CreditGauge';
import { DecisionPathView } from '../components/DecisionPathView';
import { ContributionChart } from '../components/ExplanationChart';
import { PrintReportModal, type PrintableReportData } from '../components/PrintReportModal';
import { RiskIndicator, getRiskBgSoft } from '../components/RiskBadge';
import { classifyCustomerSegment } from '../data/defaultConfig';
import { encodeRepaymentHistory } from '../ml/preprocessing';
import { type TrainedMLPipeline, runComprehensivePrediction } from '../ml/trainModels';
import type {
  ComprehensivePrediction,
  CustomerProfile,
  EmploymentType,
  LoanAssessmentRecord,
  PricingConfig,
  RepaymentHistoryLevel,
  SegmentCriteria,
} from '../types';
import { exportToCSV, formatINR, formatPercent } from '../utils/formatters';

interface NewLoanAssessmentProps {
  customers: CustomerProfile[];
  pipeline: TrainedMLPipeline;
  pricing: PricingConfig;
  segments: SegmentCriteria[];
  reviewerName: string;
  onSaveAssessment: (record: LoanAssessmentRecord) => void;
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

export function NewLoanAssessment({
  customers,
  pipeline,
  pricing,
  segments,
  reviewerName,
  onSaveAssessment,
}: NewLoanAssessmentProps) {
  const [customerName, setCustomerName] = useState('Raghavendra Kulkarni');
  const [accountNumber, setAccountNumber] = useState('10020104');
  const [age, setAge] = useState(33);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Salaried - Private');
  const [employmentYears, setEmploymentYears] = useState(6);

  const [annualIncome, setAnnualIncome] = useState(1_200_000);
  const [monthlyIncome, setMonthlyIncome] = useState(100_000);
  const [existingLoanAmount, setExistingLoanAmount] = useState(360_000);
  const [existingMonthlyEMI, setExistingMonthlyEMI] = useState(18_000);
  const [requestedLoanAmount, setRequestedLoanAmount] = useState(1_100_000);
  const [requestedTenureYears, setRequestedTenureYears] = useState(6);
  const [creditScore, setCreditScore] = useState(742);
  const [repaymentHistory, setRepaymentHistory] = useState<RepaymentHistoryLevel>('Good');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [result, setResult] = useState<ComprehensivePrediction | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [printReport, setPrintReport] = useState<PrintableReportData | null>(null);

  const loadExistingCustomer = (acct: string) => {
    const found = customers.find((c) => c.accountNumber === acct);
    if (!found) return;
    setCustomerName(found.name);
    setAccountNumber(found.accountNumber);
    setAge(found.age);
    setEmploymentType(found.employmentType);
    setEmploymentYears(found.employmentYears);
    setAnnualIncome(found.annualIncome);
    setMonthlyIncome(found.monthlyIncome);
    setExistingLoanAmount(found.existingLoanAmount);
    setExistingMonthlyEMI(found.existingMonthlyEMI);
    setRequestedLoanAmount(found.requestedLoanAmount);
    setRequestedTenureYears(found.requestedTenureYears);
    setCreditScore(found.creditScore);
    setRepaymentHistory(found.repaymentHistory);
    setResult(null);
    setSavedToast(false);
    setError('');
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Please enter the customer name.');
      return;
    }
    if (!accountNumber.trim()) {
      setError('Please enter a demo account number.');
      return;
    }
    if (annualIncome <= 0 || monthlyIncome <= 0) {
      setError('Income values must be greater than zero.');
      return;
    }
    if (requestedLoanAmount <= 0 || requestedTenureYears <= 0) {
      setError('Requested loan amount and tenure must be positive.');
      return;
    }
    if (creditScore < 300 || creditScore > 900) {
      setError('Synthetic credit score must be between 300 and 900.');
      return;
    }

    setError('');
    setSavedToast(false);
    const pred = runComprehensivePrediction(
      pipeline,
      {
        age,
        employmentType,
        employmentYears,
        annualIncome,
        monthlyIncome,
        existingLoanAmount,
        existingMonthlyEMI,
        requestedLoanAmount,
        requestedTenureYears,
        creditScore,
        repaymentHistory,
      },
      pricing
    );
    setResult(pred);
  };

  const handleSave = () => {
    if (!result) return;
    const seg = classifyCustomerSegment(
      {
        creditScore,
        annualIncome,
        repaymentHistoryScore: encodeRepaymentHistory(repaymentHistory),
        employmentYears,
        existingMonthlyEMI,
        monthlyIncome,
      },
      segments
    );

    const record: LoanAssessmentRecord = {
      id: `asmt-${Date.now()}`,
      customerId: `cust-${accountNumber.trim()}`,
      accountNumber: accountNumber.trim(),
      customerName: customerName.trim(),
      createdAt: new Date().toISOString(),
      reviewedBy: reviewerName,
      status:
        result.riskCategory === 'High Risk'
          ? 'Flagged High Risk'
          : result.riskCategory === 'Low Risk'
            ? 'Recommended for Review'
            : 'Under Review',
      notes: notes.trim(),
      inputSnapshot: {
        age,
        employmentType,
        employmentYears,
        annualIncome,
        monthlyIncome,
        existingLoanAmount,
        existingMonthlyEMI,
        requestedLoanAmount,
        requestedTenureYears,
        creditScore,
        repaymentHistory,
      },
      prediction: result,
      segment: seg,
    };

    onSaveAssessment(record);
    setSavedToast(true);
  };

  const handleExportCSV = () => {
    if (!result) return;
    exportToCSV(
      `loanwise-assessment-${accountNumber}.csv`,
      ['Field', 'Value'],
      [
        ['Customer Name', customerName],
        ['Demo Account Number', accountNumber],
        ['Age', age],
        ['Employment Type', employmentType],
        ['Employment Years', employmentYears],
        ['Annual Income (INR)', annualIncome],
        ['Monthly Income (INR)', monthlyIncome],
        ['Existing Loan Amount (INR)', existingLoanAmount],
        ['Existing Monthly EMI (INR)', existingMonthlyEMI],
        ['Requested Loan Amount (INR)', requestedLoanAmount],
        ['Requested Tenure (Years)', requestedTenureYears],
        ['Synthetic Credit Score', creditScore],
        ['Repayment History', repaymentHistory],
        ['Ensemble Default Probability (%)', (result.ensembleProbability * 100).toFixed(2)],
        ['Logistic Regression Prob (%)', (result.logisticRegression.probability * 100).toFixed(2)],
        ['Decision Tree Prob (%)', (result.decisionTree.probability * 100).toFixed(2)],
        ['Random Forest Prob (%)', (result.randomForest.probability * 100).toFixed(2)],
        ['Risk Category', result.riskCategory],
        ['Est. Maximum Loan (INR)', result.eligibility.maxLoanAmount],
        ['Suggested Loan Amount (INR)', result.eligibility.suggestedLoanAmount],
        ['Suggested Tenure (Years)', result.eligibility.suggestedTenureYears],
        ['Indicative Rate Range', `${result.eligibility.estimatedInterestRateMin}% - ${result.eligibility.estimatedInterestRateMax}%`],
        ['Est. Monthly EMI (INR)', result.eligibility.estimatedMonthlyEMI],
        ['Summary Explanation', result.summaryText],
      ]
    );
  };

  const openPrintPreview = () => {
    if (!result) return;
    const seg = classifyCustomerSegment(
      {
        creditScore,
        annualIncome,
        repaymentHistoryScore: encodeRepaymentHistory(repaymentHistory),
        employmentYears,
        existingMonthlyEMI,
        monthlyIncome,
      },
      segments
    );

    setPrintReport({
      customerName,
      accountNumber,
      assessedAt: new Date().toISOString(),
      reviewedBy: reviewerName,
      segment: seg,
      input: {
        age,
        employmentType,
        employmentYears,
        annualIncome,
        monthlyIncome,
        existingLoanAmount,
        existingMonthlyEMI,
        requestedLoanAmount,
        requestedTenureYears,
        creditScore,
        repaymentHistory,
      },
      prediction: result,
      notes,
    });
  };

  return (
    <div className="space-y-6">
      {/* Quick Load Existing Demo Account */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Enter new applicant details manually or pre-fill from an existing demo account:
        </div>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) loadExistingCustomer(e.target.value);
          }}
          aria-label="Pre-fill from demo account"
          className="px-3 py-1.5 border border-slate-300 rounded-md text-xs font-medium text-[#0F1F33] bg-white focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
        >
          <option value="">Load existing customer...</option>
          {customers.slice(0, 12).map((c) => (
            <option key={c.id} value={c.accountNumber}>
              {c.accountNumber} — {c.name} (Score {c.creditScore})
            </option>
          ))}
        </select>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6"
      >
        {error && (
          <div className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-2.5">
            {error}
          </div>
        )}

        <div>
          <h2 className="text-sm font-bold text-[#142B4A] pb-2 border-b border-slate-200 mb-4">
            Personal & Employment Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Demo Account Number</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
              <input
                type="number"
                min={21}
                max={70}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Duration (Years)</label>
              <input
                type="number"
                min={0}
                max={45}
                step={0.5}
                value={employmentYears}
                onChange={(e) => setEmploymentYears(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Previous Repayment History</label>
              <select
                value={repaymentHistory}
                onChange={(e) => setRepaymentHistory(e.target.value as RepaymentHistoryLevel)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              >
                {REPAYMENT_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#142B4A] pb-2 border-b border-slate-200 mb-4">
            Financial Information (INR)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Income (₹)</label>
              <input
                type="number"
                min={60000}
                step={10000}
                value={annualIncome}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAnnualIncome(val);
                  setMonthlyIncome(Math.round(val / 12));
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Income (₹)</label>
              <input
                type="number"
                min={5000}
                step={1000}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Loan Amount (₹)</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={existingLoanAmount}
                onChange={(e) => setExistingLoanAmount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Monthly EMI (₹)</label>
              <input
                type="number"
                min={0}
                step={500}
                value={existingMonthlyEMI}
                onChange={(e) => setExistingMonthlyEMI(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requested Loan Amount (₹)</label>
              <input
                type="number"
                min={25000}
                step={25000}
                value={requestedLoanAmount}
                onChange={(e) => setRequestedLoanAmount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requested Loan Tenure (Years)</label>
              <input
                type="number"
                min={1}
                max={20}
                value={requestedTenureYears}
                onChange={(e) => setRequestedTenureYears(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Synthetic Credit Score (300–900)</label>
              <input
                type="number"
                min={300}
                max={900}
                value={creditScore}
                onChange={(e) => setCreditScore(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Analyst Review Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Salary slip verified in demo review..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#3267A8]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setSavedToast(false);
              setNotes('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Result</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#142B4A] hover:bg-[#1C3A63] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Analyze Loan Application</span>
          </button>
        </div>
      </form>

      {/* Assessment Results */}
      {result && (
        <div className="space-y-5">
          {/* Action Bar */}
          <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <FileText className="w-5 h-5 text-[#142B4A]" />
              <div>
                <div className="text-sm font-bold text-[#142B4A]">
                  ML Analysis Complete — {customerName} ({accountNumber})
                </div>
                <div className="text-xs text-slate-500">
                  Evaluated with Logistic Regression, Decision Tree, and Random Forest
                </div>
              </div>
              {savedToast && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4" /> Saved to LocalStorage
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Assessment</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#142B4A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={openPrintPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#142B4A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>
          </div>

          {/* Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
              <RingGauge
                value={(1 - result.ensembleProbability) * 100}
                label="Repayment"
                sublabel="Confidence"
                color={
                  result.riskCategory === 'Low Risk'
                    ? '#15803D'
                    : result.riskCategory === 'Medium Risk'
                      ? '#B45309'
                      : '#B91C1C'
                }
                displayValue={formatPercent(result.ensembleProbability * 100, 1)}
              />
              <div className="space-y-2.5 flex-1">
                <div className={`inline-flex px-3 py-1 rounded-md border text-xs font-semibold ${getRiskBgSoft(result.riskCategory)}`}>
                  <RiskIndicator risk={result.riskCategory} compact />
                </div>
                <div className="text-xs text-slate-600">
                  Ensemble Default Probability: <strong className="font-mono text-[#0F1F33]">{formatPercent(result.ensembleProbability * 100, 1)}</strong>
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Est. Max Loan:</span>
                    <strong className="font-mono">{formatINR(result.eligibility.maxLoanAmount)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Suggested Amount:</span>
                    <strong className="font-mono">{formatINR(result.eligibility.suggestedLoanAmount)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Suggested Tenure:</span>
                    <strong className="font-mono">{result.eligibility.suggestedTenureYears} yrs</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Rate Range:</span>
                    <strong className="font-mono">
                      {result.eligibility.estimatedInterestRateMin}%–{result.eligibility.estimatedInterestRateMax}%
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            {/* Side-by-side Model Comparison */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
              <h3 className="text-[15px] font-bold text-[#142B4A] mb-3">
                Model Predictions Breakdown
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="text-left font-semibold px-3 py-2.5">Model</th>
                      <th className="text-right font-semibold px-3 py-2.5">Default Prob.</th>
                      <th className="text-left font-semibold px-3 py-2.5">Risk Tier</th>
                      <th className="text-left font-semibold px-3 py-2.5">Evidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-3 py-2.5 font-medium">Logistic Regression</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatPercent(result.logisticRegression.probability * 100, 1)}
                      </td>
                      <td className="px-3 py-2.5">
                        <RiskIndicator risk={result.logisticRegression.riskCategory} compact />
                      </td>
                      <td className="px-3 py-2.5 text-xs font-mono text-slate-600">
                        Log-odds: {result.logisticRegression.logOdds.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-medium">Decision Tree (CART)</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatPercent(result.decisionTree.probability * 100, 1)}
                      </td>
                      <td className="px-3 py-2.5">
                        <RiskIndicator risk={result.decisionTree.riskCategory} compact />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        Depth {result.decisionTree.path.length} · n={result.decisionTree.leafSamples}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-medium">Random Forest</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatPercent(result.randomForest.probability * 100, 1)}
                      </td>
                      <td className="px-3 py-2.5">
                        <RiskIndicator risk={result.randomForest.riskCategory} compact />
                      </td>
                      <td className="px-3 py-2.5 text-xs font-mono text-slate-600">
                        {result.randomForest.treeVotesDefault}/{result.randomForest.totalTrees} trees flag default
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                {result.summaryText}
              </p>
            </section>
          </div>

          {/* XAI Chart + Decision Path */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
              <h3 className="text-[15px] font-bold text-[#142B4A]">
                Explainable AI Report — Feature Contributions
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Exact standardized log-odds impact from trained Logistic Regression model.
              </p>
              <ContributionChart contributions={result.logisticRegression.contributions} />
            </section>

            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
              <h3 className="text-[15px] font-bold text-[#142B4A]">
                Decision Tree Path Used
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Step-by-step split rules applied by the trained CART model.
              </p>
              <DecisionPathView prediction={result.decisionTree} />
            </section>
          </div>
        </div>
      )}

      {printReport && (
        <PrintReportModal report={printReport} onClose={() => setPrintReport(null)} />
      )}
    </div>
  );
}
