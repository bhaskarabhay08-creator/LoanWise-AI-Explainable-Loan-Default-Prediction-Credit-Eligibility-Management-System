import type {
  EmploymentType,
  FeatureVector,
  RepaymentHistoryLevel,
} from '../types';
import { formatINRCompact, formatPercent } from '../utils/formatters';
import { SeededRandom } from '../utils/seededRandom';

export const FEATURE_KEYS: (keyof FeatureVector)[] = [
  'creditScore',
  'annualIncome',
  'existingDebt',
  'loanAmount',
  'dtiRatio',
  'employmentStability',
  'repaymentHistory',
  'loanToIncome',
];

export interface FeatureMeta {
  key: keyof FeatureVector;
  label: string;
  shortLabel: string;
  format: (v: number) => string;
  /** True if higher raw value generally increases default risk */
  higherIsRiskier: boolean;
}

export const FEATURE_META: Record<keyof FeatureVector, FeatureMeta> = {
  creditScore: {
    key: 'creditScore',
    label: 'Credit Score',
    shortLabel: 'Credit Score',
    format: (v) => `${Math.round(v)} / 900`,
    higherIsRiskier: false,
  },
  annualIncome: {
    key: 'annualIncome',
    label: 'Annual Income',
    shortLabel: 'Income',
    format: (v) => formatINRCompact(v),
    higherIsRiskier: false,
  },
  existingDebt: {
    key: 'existingDebt',
    label: 'Existing Debt',
    shortLabel: 'Existing Debt',
    format: (v) => formatINRCompact(v),
    higherIsRiskier: true,
  },
  loanAmount: {
    key: 'loanAmount',
    label: 'Requested Loan Amount',
    shortLabel: 'Loan Amount',
    format: (v) => formatINRCompact(v),
    higherIsRiskier: true,
  },
  dtiRatio: {
    key: 'dtiRatio',
    label: 'Debt-to-Income Ratio',
    shortLabel: 'DTI Ratio',
    format: (v) => formatPercent(v * 100, 1),
    higherIsRiskier: true,
  },
  employmentStability: {
    key: 'employmentStability',
    label: 'Employment Stability',
    shortLabel: 'Employment',
    format: (v) => `${v.toFixed(1)} / 10`,
    higherIsRiskier: false,
  },
  repaymentHistory: {
    key: 'repaymentHistory',
    label: 'Repayment History Score',
    shortLabel: 'Repayment',
    format: (v) => `${Math.round(v)} / 100`,
    higherIsRiskier: false,
  },
  loanToIncome: {
    key: 'loanToIncome',
    label: 'Loan-to-Income Ratio',
    shortLabel: 'Loan/Income',
    format: (v) => `${v.toFixed(2)}×`,
    higherIsRiskier: true,
  },
};

export function encodeEmploymentStability(
  employmentType: EmploymentType,
  employmentYears: number
): number {
  const typeBase: Record<EmploymentType, number> = {
    'Salaried - Government': 3.6,
    'Salaried - Private': 2.8,
    'Self-Employed Professional': 2.5,
    'Business Owner': 2.1,
    'Contract / Freelance': 1.2,
  };
  const base = typeBase[employmentType] ?? 2.2;
  const tenureBoost = Math.min(6.4, Math.max(0, employmentYears) * 0.68);
  return Math.min(10, Math.max(0.5, Number((base + tenureBoost).toFixed(2))));
}

export function encodeRepaymentHistory(level: RepaymentHistoryLevel): number {
  const mapping: Record<RepaymentHistoryLevel, number> = {
    Excellent: 94,
    Good: 80,
    Fair: 62,
    Poor: 38,
    'Defaulted Previously': 16,
  };
  return mapping[level] ?? 65;
}

export function buildFeatureVector(params: {
  creditScore?: number | null;
  annualIncome?: number | null;
  monthlyIncome?: number | null;
  existingLoanAmount?: number | null;
  existingMonthlyEMI?: number | null;
  requestedLoanAmount?: number | null;
  employmentType: EmploymentType;
  employmentYears?: number | null;
  repaymentHistory: RepaymentHistoryLevel;
  repaymentHistoryScore?: number | null;
}): FeatureVector {
  const annualIncome = Math.max(
    60_000,
    params.annualIncome ?? (params.monthlyIncome ? params.monthlyIncome * 12 : 600_000)
  );
  const monthlyIncome = params.monthlyIncome && params.monthlyIncome > 0
    ? params.monthlyIncome
    : annualIncome / 12;
  const existingDebt = Math.max(0, params.existingLoanAmount ?? 0);
  const existingEMI = Math.max(0, params.existingMonthlyEMI ?? existingDebt * 0.018);
  const loanAmount = Math.max(25_000, params.requestedLoanAmount ?? 300_000);
  const creditScore = Math.min(900, Math.max(300, params.creditScore ?? 650));
  const employmentYears = Math.max(0, params.employmentYears ?? 2);
  const employmentStability = encodeEmploymentStability(params.employmentType, employmentYears);
  const repaymentHistory =
    params.repaymentHistoryScore !== null && params.repaymentHistoryScore !== undefined
      ? Math.min(100, Math.max(0, params.repaymentHistoryScore))
      : encodeRepaymentHistory(params.repaymentHistory);

  // DTI uses existing monthly EMI relative to monthly income (plus light weight for overall debt)
  const dtiRatio = Math.min(1.5, Math.max(0, existingEMI / Math.max(1, monthlyIncome)));
  const loanToIncome = Math.min(8, Math.max(0.05, loanAmount / annualIncome));

  return {
    creditScore,
    annualIncome,
    existingDebt,
    loanAmount,
    dtiRatio,
    employmentStability,
    repaymentHistory,
    loanToIncome,
  };
}

export interface RawDatasetRow {
  features: (number | null)[]; // ordered as FEATURE_KEYS
  label: 0 | 1; // 1 = Default, 0 = Repaid
}

export interface DatasetRow {
  x: number[]; // cleaned, unscaled features ordered as FEATURE_KEYS
  z: number[]; // z-score standardized features
  y: 0 | 1;
}

export interface ScalerParams {
  medians: number[];
  means: number[];
  stds: number[];
}

export function vectorToArray(vec: FeatureVector): number[] {
  return FEATURE_KEYS.map((k) => vec[k]);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function fitScaler(rows: RawDatasetRow[]): ScalerParams {
  const numFeatures = FEATURE_KEYS.length;
  const medians: number[] = [];
  const means: number[] = [];
  const stds: number[] = [];

  for (let j = 0; j < numFeatures; j++) {
    const valid = rows
      .map((r) => r.features[j])
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const med = median(valid);
    medians.push(med);

    const imputed = rows.map((r) =>
      r.features[j] !== null && Number.isFinite(r.features[j] as number)
        ? (r.features[j] as number)
        : med
    );
    const mean = imputed.reduce((a, b) => a + b, 0) / Math.max(1, imputed.length);
    const variance =
      imputed.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) /
      Math.max(1, imputed.length);
    const std = Math.sqrt(variance) || 1;
    means.push(mean);
    stds.push(std);
  }

  return { medians, means, stds };
}

export function imputeRow(features: (number | null)[], scaler: ScalerParams): number[] {
  return features.map((v, j) =>
    v !== null && Number.isFinite(v) ? (v as number) : scaler.medians[j]
  );
}

export function standardizeRow(x: number[], scaler: ScalerParams): number[] {
  return x.map((v, j) => (v - scaler.means[j]) / scaler.stds[j]);
}

function sigmoid(x: number): number {
  const clamped = Math.max(-30, Math.min(30, x));
  return 1 / (1 + Math.exp(-clamped));
}

/**
 * Generates a realistic synthetic Indian retail lending dataset with
 * occasional missing values (~2%) to demonstrate imputation during preprocessing.
 * Target default rate ~28% with meaningful overlapping feature distributions.
 */
export function generateSyntheticDataset(
  count: number,
  seed: number
): { rows: RawDatasetRow[]; missingImputedCount: number } {
  const rng = new SeededRandom(seed);
  const rows: RawDatasetRow[] = [];
  let missingImputedCount = 0;

  for (let i = 0; i < count; i++) {
    // Latent borrower profile archetype
    const u = rng.next();
    let creditScore: number;
    let annualIncome: number;
    let repaymentHistory: number;
    let employmentStability: number;
    let dtiRatio: number;

    if (u < 0.38) {
      // Strong salaried / prime borrower
      creditScore = rng.nextGaussian(768, 42);
      annualIncome = Math.exp(rng.nextGaussian(13.9, 0.48)); // ~₹11L median
      repaymentHistory = rng.nextGaussian(88, 9);
      employmentStability = rng.nextGaussian(7.4, 1.5);
      dtiRatio = Math.max(0.03, rng.nextGaussian(0.22, 0.11));
    } else if (u < 0.76) {
      // Middle-tier retail borrower
      creditScore = rng.nextGaussian(678, 52);
      annualIncome = Math.exp(rng.nextGaussian(13.45, 0.5)); // ~₹6.9L median
      repaymentHistory = rng.nextGaussian(69, 14);
      employmentStability = rng.nextGaussian(5.0, 1.8);
      dtiRatio = Math.max(0.05, rng.nextGaussian(0.36, 0.14));
    } else {
      // Higher-risk / thin-file / leveraged borrower
      creditScore = rng.nextGaussian(575, 62);
      annualIncome = Math.exp(rng.nextGaussian(13.0, 0.48)); // ~₹4.4L median
      repaymentHistory = rng.nextGaussian(42, 17);
      employmentStability = rng.nextGaussian(3.1, 1.6);
      dtiRatio = Math.max(0.12, rng.nextGaussian(0.54, 0.18));
    }

    creditScore = Math.round(Math.min(900, Math.max(320, creditScore)));
    annualIncome = Math.round(Math.min(6_500_000, Math.max(180_000, annualIncome)));
    repaymentHistory = Math.round(Math.min(100, Math.max(8, repaymentHistory)));
    employmentStability = Number(Math.min(10, Math.max(0.6, employmentStability)).toFixed(2));
    dtiRatio = Number(Math.min(1.15, Math.max(0.02, dtiRatio)).toFixed(3));

    const existingDebt = Math.round(
      Math.max(0, annualIncome * dtiRatio * rng.nextGaussian(1.75, 0.45))
    );
    const loanToIncome = Number(
      Math.min(5.8, Math.max(0.15, Math.exp(rng.nextGaussian(-0.05, 0.58)))).toFixed(2)
    );
    const loanAmount = Math.round(Math.min(7_500_000, Math.max(50_000, annualIncome * loanToIncome)));

    // Realistic latent log-odds of default (includes irreducible market noise)
    const latentLogOdds =
      -0.85 -
      0.0155 * (creditScore - 675) -
      0.00000075 * (annualIncome - 750_000) +
      0.00000095 * (existingDebt - 300_000) +
      0.00000055 * (loanAmount - 500_000) +
      3.9 * (dtiRatio - 0.34) -
      0.24 * (employmentStability - 5.1) -
      0.036 * (repaymentHistory - 68) +
      0.58 * (loanToIncome - 1.1) +
      // Mild non-linear risk spike for simultaneous low score & high DTI
      (creditScore < 620 && dtiRatio > 0.45 ? 1.1 : 0) +
      (repaymentHistory < 40 && loanToIncome > 1.8 ? 0.8 : 0) +
      rng.nextGaussian(0, 0.88);

    const pDefault = sigmoid(latentLogOdds);
    const label: 0 | 1 = rng.next() < pDefault ? 1 : 0;

    const rawVec: (number | null)[] = [
      creditScore,
      annualIncome,
      existingDebt,
      loanAmount,
      dtiRatio,
      employmentStability,
      repaymentHistory,
      loanToIncome,
    ];

    // Inject ~1.5% realistic missing values to demonstrate imputation
    if (rng.next() < 0.015) {
      rawVec[1] = null;
      missingImputedCount++;
    }
    if (rng.next() < 0.012) {
      rawVec[5] = null;
      missingImputedCount++;
    }

    rows.push({ features: rawVec, label });
  }

  return { rows, missingImputedCount };
}

/**
 * Stratified train / test split preserving class ratio
 */
export function stratifiedSplit(
  rows: RawDatasetRow[],
  testRatio: number,
  seed: number
): { trainRaw: RawDatasetRow[]; testRaw: RawDatasetRow[] } {
  const rng = new SeededRandom(seed + 101);
  const pos = rng.shuffle(rows.filter((r) => r.label === 1));
  const neg = rng.shuffle(rows.filter((r) => r.label === 0));

  const posTestCount = Math.max(1, Math.round(pos.length * testRatio));
  const negTestCount = Math.max(1, Math.round(neg.length * testRatio));

  const testRaw = rng.shuffle([...pos.slice(0, posTestCount), ...neg.slice(0, negTestCount)]);
  const trainRaw = rng.shuffle([...pos.slice(posTestCount), ...neg.slice(negTestCount)]);

  return { trainRaw, testRaw };
}
