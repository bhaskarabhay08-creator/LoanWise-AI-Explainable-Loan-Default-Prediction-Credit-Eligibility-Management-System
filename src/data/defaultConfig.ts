import type {
  CustomerProfile,
  CustomerSegmentName,
  PricingConfig,
  SegmentCriteria,
  TrainingConfig,
} from '../types';

export const DEFAULT_TRAINING_CONFIG: TrainingConfig = {
  seed: 42,
  datasetSize: 1200,
  testSplitRatio: 0.25,
  lrLearningRate: 0.12,
  lrEpochs: 350,
  lrLambda: 1.5,
  dtMaxDepth: 5,
  dtMinSamplesSplit: 16,
  rfNumTrees: 25,
  rfMaxDepth: 6,
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  baseRate: 8.5,
  lowRiskSpreadMin: 0.0,
  lowRiskSpreadMax: 1.5,
  mediumRiskSpreadMin: 2.0,
  mediumRiskSpreadMax: 4.0,
  highRiskSpreadMin: 4.75,
  highRiskSpreadMax: 7.5,
  maxDtiForEligibility: 50,
  maxTenureYears: 20,
  incomeMultiplierLow: 4.5,
  incomeMultiplierMed: 3.0,
  incomeMultiplierHigh: 1.5,
  disclaimerNote:
    'Indicative pricing ranges for academic and internship demonstration only. Actual interest rates depend on verified KYC, collateral, bureau reports, and lender credit policy.',
};

export const DEFAULT_SEGMENT_CRITERIA: SegmentCriteria[] = [
  {
    name: 'Diamond',
    minCreditScore: 780,
    minAnnualIncome: 1_800_000,
    minRepaymentScore: 88,
    minEmploymentYears: 5,
    maxDtiPercent: 30,
    suggestedLoanMin: 1_500_000,
    suggestedLoanMax: 7_500_000,
    suggestedTenureYears: 15,
    riskProfile: 'Low Risk',
    description: 'High-income, long-tenure borrowers with consistently punctual repayment records and low leverage.',
    color: '#142B4A',
  },
  {
    name: 'Platinum',
    minCreditScore: 730,
    minAnnualIncome: 1_000_000,
    minRepaymentScore: 76,
    minEmploymentYears: 3,
    maxDtiPercent: 40,
    suggestedLoanMin: 750_000,
    suggestedLoanMax: 3_500_000,
    suggestedTenureYears: 10,
    riskProfile: 'Low Risk',
    description: 'Strong salaried or professional earners maintaining healthy credit utilization and dependable repayment.',
    color: '#3267A8',
  },
  {
    name: 'Gold',
    minCreditScore: 650,
    minAnnualIncome: 550_000,
    minRepaymentScore: 60,
    minEmploymentYears: 2,
    maxDtiPercent: 52,
    suggestedLoanMin: 250_000,
    suggestedLoanMax: 1_200_000,
    suggestedTenureYears: 7,
    riskProfile: 'Medium Risk',
    description: 'Steady mid-income applicants suitable for standard review with moderate debt-to-income monitoring.',
    color: '#64748B',
  },
  {
    name: 'Silver',
    minCreditScore: 300,
    minAnnualIncome: 0,
    minRepaymentScore: 0,
    minEmploymentYears: 0,
    maxDtiPercent: 100,
    suggestedLoanMin: 50_000,
    suggestedLoanMax: 350_000,
    suggestedTenureYears: 4,
    riskProfile: 'High Risk',
    description: 'Thin-file, early-career, or leveraged borrowers requiring enhanced manual credit assessment.',
    color: '#94A3B8',
  },
];

export function classifyCustomerSegment(
  customer: Pick<
    CustomerProfile,
    'creditScore' | 'annualIncome' | 'repaymentHistoryScore' | 'employmentYears' | 'existingMonthlyEMI' | 'monthlyIncome'
  >,
  criteriaList: SegmentCriteria[]
): CustomerSegmentName {
  const dtiPercent =
    (customer.existingMonthlyEMI / Math.max(1, customer.monthlyIncome || customer.annualIncome / 12)) *
    100;

  // Evaluate from highest tier down to Silver
  const ordered: CustomerSegmentName[] = ['Diamond', 'Platinum', 'Gold', 'Silver'];
  for (const tierName of ordered) {
    const rule = criteriaList.find((c) => c.name === tierName);
    if (!rule) continue;
    if (
      customer.creditScore >= rule.minCreditScore &&
      customer.annualIncome >= rule.minAnnualIncome &&
      customer.repaymentHistoryScore >= rule.minRepaymentScore &&
      customer.employmentYears >= rule.minEmploymentYears &&
      dtiPercent <= rule.maxDtiPercent
    ) {
      return tierName;
    }
  }
  return 'Silver';
}

export const DEMO_STAFF_ACCOUNTS = [
  {
    username: 'admin.credit',
    email: 'staff@loanwise-demo.in',
    password: 'LoanWise@2026',
    name: 'Ananya Deshmukh',
    roleTitle: 'Senior Credit Analyst',
  },
  {
    username: 'officer.risk',
    email: 'risk@loanwise-demo.in',
    password: 'RiskDemo@2026',
    name: 'Rohan Kulkarni',
    roleTitle: 'Risk Model Reviewer',
  },
] as const;
