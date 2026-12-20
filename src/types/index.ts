export type RiskCategory = 'Low Risk' | 'Medium Risk' | 'High Risk';

export type EmploymentType =
  | 'Salaried - Government'
  | 'Salaried - Private'
  | 'Self-Employed Professional'
  | 'Business Owner'
  | 'Contract / Freelance';

export type RepaymentHistoryLevel =
  | 'Excellent'
  | 'Good'
  | 'Fair'
  | 'Poor'
  | 'Defaulted Previously';

export type CustomerSegmentName = 'Silver' | 'Gold' | 'Platinum' | 'Diamond';

export interface CustomerProfile {
  id: string;
  accountNumber: string;
  name: string;
  email: string;
  phone: string;
  city: string;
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
  repaymentHistoryScore: number; // 0 to 100
  createdAt: string;
  lastAssessedAt: string;
  monthlyRepayments: {
    month: string;
    status: 'On Time' | 'Late (1-15d)' | 'Late (15-30d)' | 'Missed';
  }[];
}

export interface FeatureVector {
  creditScore: number;
  annualIncome: number;
  existingDebt: number;
  loanAmount: number;
  dtiRatio: number; // 0..1+
  employmentStability: number; // 0..10 scale combining years & type
  repaymentHistory: number; // 0..100 scale
  loanToIncome: number; // loanAmount / annualIncome
}

export interface FeatureContribution {
  featureKey: keyof FeatureVector;
  label: string;
  rawValue: number;
  formattedValue: string;
  contribution: number; // positive = increases default risk, negative = reduces default risk
  direction: 'increases_risk' | 'reduces_risk';
  explanation: string;
}

export interface DecisionPathStep {
  nodeId: number;
  featureKey: keyof FeatureVector;
  featureLabel: string;
  threshold: number;
  formattedThreshold: string;
  actualValue: number;
  formattedActual: string;
  operator: '<=' | '>';
  wentLeft: boolean;
  samplesAtNode: number;
  defaultRateAtNode: number;
  gini: number;
}

export interface DecisionTreePrediction {
  probability: number;
  predictedDefault: 0 | 1;
  riskCategory: RiskCategory;
  path: DecisionPathStep[];
  leafSamples: number;
  leafDefaultRate: number;
}

export interface SingleModelPrediction {
  modelName: 'Logistic Regression' | 'Decision Tree' | 'Random Forest';
  probability: number; // 0..1 default probability
  predictedDefault: 0 | 1;
  riskCategory: RiskCategory;
}

export interface LoanEligibilityEstimate {
  eligible: boolean;
  eligibilityScore: number; // 0..100
  maxLoanAmount: number;
  suggestedLoanAmount: number;
  suggestedTenureYears: number;
  estimatedInterestRateMin: number;
  estimatedInterestRateMax: number;
  estimatedInterestRateMid: number;
  estimatedMonthlyEMI: number;
  totalRepayment: number;
  totalInterest: number;
  projectedDTI: number; // percentage 0..100
  affordabilityLabel: 'Comfortable' | 'Moderate' | 'Stretched' | 'High Burden';
}

export interface ComprehensivePrediction {
  features: FeatureVector;
  logisticRegression: SingleModelPrediction & {
    logOdds: number;
    contributions: FeatureContribution[];
  };
  decisionTree: DecisionTreePrediction;
  randomForest: SingleModelPrediction & {
    treeVotesDefault: number;
    totalTrees: number;
    treeProbabilities: number[];
  };
  ensembleProbability: number;
  riskCategory: RiskCategory;
  eligibility: LoanEligibilityEstimate;
  factorsIncreasingRisk: FeatureContribution[];
  factorsReducingRisk: FeatureContribution[];
  summaryText: string;
}

export interface LoanAssessmentRecord {
  id: string;
  customerId: string;
  accountNumber: string;
  customerName: string;
  createdAt: string;
  reviewedBy: string;
  status: 'Under Review' | 'Recommended for Review' | 'Flagged High Risk' | 'Archived';
  notes: string;
  inputSnapshot: {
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
  segment: CustomerSegmentName;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface RocPoint {
  threshold: number;
  fpr: number;
  tpr: number;
}

export interface ModelEvaluationMetrics {
  modelName: 'Logistic Regression' | 'Decision Tree' | 'Random Forest';
  trained: boolean;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  auc: number;
  confusionMatrix: ConfusionMatrix;
  rocCurve: RocPoint[];
  trainingTimeMs: number;
  testSampleCount: number;
}

export interface FeatureImportanceItem {
  featureKey: keyof FeatureVector;
  label: string;
  logisticCoef: number; // standardized coefficient
  logisticAbsImportance: number;
  treeGiniImportance: number;
  forestGiniImportance: number;
  permutationImportance: number;
}

export interface TrainingConfig {
  seed: number;
  datasetSize: number;
  testSplitRatio: number; // e.g., 0.25
  lrLearningRate: number;
  lrEpochs: number;
  lrLambda: number; // L2 regularization
  dtMaxDepth: number;
  dtMinSamplesSplit: number;
  rfNumTrees: number;
  rfMaxDepth: number;
}

export interface SegmentCriteria {
  name: CustomerSegmentName;
  minCreditScore: number;
  minAnnualIncome: number;
  minRepaymentScore: number;
  minEmploymentYears: number;
  maxDtiPercent: number;
  suggestedLoanMin: number;
  suggestedLoanMax: number;
  suggestedTenureYears: number;
  riskProfile: RiskCategory;
  description: string;
  color: string;
}

export interface PricingConfig {
  baseRate: number;
  lowRiskSpreadMin: number;
  lowRiskSpreadMax: number;
  mediumRiskSpreadMin: number;
  mediumRiskSpreadMax: number;
  highRiskSpreadMin: number;
  highRiskSpreadMax: number;
  maxDtiForEligibility: number; // e.g., 55%
  maxTenureYears: number;
  incomeMultiplierLow: number;
  incomeMultiplierMed: number;
  incomeMultiplierHigh: number;
  disclaimerNote: string;
}

export interface AuthSession {
  role: 'customer' | 'staff';
  accountNumber?: string;
  staffName?: string;
  staffEmail?: string;
  staffUsername?: string;
  loggedInAt: string;
}

export interface MonthlyTrendPoint {
  month: string;
  applications: number;
  lowRisk: number;
  mediumRisk: number;
  highRisk: number;
  totalRequestedLakhs: number;
}
