import type {
  ComprehensivePrediction,
  EmploymentType,
  FeatureImportanceItem,
  LoanEligibilityEstimate,
  ModelEvaluationMetrics,
  PricingConfig,
  RepaymentHistoryLevel,
  TrainingConfig,
} from '../types';
import { calculateEMI, formatINRCompact } from '../utils/formatters';
import {
  type DecisionTreeModel,
  predictDecisionTreeProba,
  traceDecisionTreePrediction,
  trainDecisionTree,
} from './decisionTree';
import { classifyRisk, evaluateModel } from './evaluation';
import {
  type LogisticRegressionModel,
  explainLogisticPrediction,
  predictLogisticProbaFromStandardized,
  trainLogisticRegression,
} from './logisticRegression';
import {
  FEATURE_KEYS,
  FEATURE_META,
  type DatasetRow,
  type ScalerParams,
  buildFeatureVector,
  fitScaler,
  generateSyntheticDataset,
  imputeRow,
  standardizeRow,
  stratifiedSplit,
} from './preprocessing';
import {
  type RandomForestModel,
  computePermutationImportance,
  predictRandomForest,
  predictRandomForestProbaFromArray,
  trainRandomForest,
} from './randomForest';

export interface TrainedMLPipeline {
  status: 'ready' | 'error';
  errorMessage?: string;
  config: TrainingConfig;
  trainedAt: string;
  datasetSummary: {
    totalRecords: number;
    trainRecords: number;
    testRecords: number;
    defaultRateOverall: number;
    defaultRateTrain: number;
    defaultRateTest: number;
    missingImputedCount: number;
  };
  scaler: ScalerParams;
  logisticModel: LogisticRegressionModel;
  decisionTreeModel: DecisionTreeModel;
  randomForestModel: RandomForestModel;
  metrics: {
    logisticRegression: ModelEvaluationMetrics;
    decisionTree: ModelEvaluationMetrics;
    randomForest: ModelEvaluationMetrics;
  };
  featureImportances: FeatureImportanceItem[];
}

export function trainAllModels(config: TrainingConfig): TrainedMLPipeline {
  try {
    const { rows, missingImputedCount } = generateSyntheticDataset(
      config.datasetSize,
      config.seed
    );
    const { trainRaw, testRaw } = stratifiedSplit(
      rows,
      config.testSplitRatio,
      config.seed
    );

    // Fit scaler strictly on training split to prevent data leakage
    const scaler = fitScaler(trainRaw);

    const trainRows: DatasetRow[] = trainRaw.map((r) => {
      const x = imputeRow(r.features, scaler);
      const z = standardizeRow(x, scaler);
      return { x, z, y: r.label };
    });

    const testRows: DatasetRow[] = testRaw.map((r) => {
      const x = imputeRow(r.features, scaler);
      const z = standardizeRow(x, scaler);
      return { x, z, y: r.label };
    });

    const yTest = testRows.map((r) => r.y);

    // 1. Train Logistic Regression
    const t0 = performance.now();
    const logisticModel = trainLogisticRegression(trainRows, scaler, {
      learningRate: config.lrLearningRate,
      epochs: config.lrEpochs,
      lambda: config.lrLambda,
    });
    const lrTrainMs = performance.now() - t0;
    const lrTestProbs = testRows.map((r) =>
      predictLogisticProbaFromStandardized(logisticModel, r.z)
    );
    const lrMetrics = evaluateModel(
      'Logistic Regression',
      yTest,
      lrTestProbs,
      lrTrainMs
    );

    // 2. Train Decision Tree
    const t1 = performance.now();
    const decisionTreeModel = trainDecisionTree(trainRows, {
      maxDepth: config.dtMaxDepth,
      minSamplesSplit: config.dtMinSamplesSplit,
    });
    const dtTrainMs = performance.now() - t1;
    const dtTestProbs = testRows.map((r) =>
      predictDecisionTreeProba(decisionTreeModel, r.x)
    );
    const dtMetrics = evaluateModel(
      'Decision Tree',
      yTest,
      dtTestProbs,
      dtTrainMs
    );

    // 3. Train Random Forest
    const t2 = performance.now();
    const randomForestModel = trainRandomForest(trainRows, {
      numTrees: config.rfNumTrees,
      maxDepth: config.rfMaxDepth,
      minSamplesSplit: Math.max(8, config.dtMinSamplesSplit),
      seed: config.seed,
    });
    const rfTrainMs = performance.now() - t2;
    const rfTestProbs = testRows.map(
      (r) => predictRandomForestProbaFromArray(randomForestModel, r.x).probability
    );
    const rfMetrics = evaluateModel(
      'Random Forest',
      yTest,
      rfTestProbs,
      rfTrainMs
    );

    // Compute real permutation importance on held-out test split
    const permImportances = computePermutationImportance(
      randomForestModel,
      testRows,
      config.seed
    );

    // Normalize LR absolute coefficients for comparison chart
    const absCoefs = logisticModel.weights.map((w) => Math.abs(w));
    const sumAbsCoef = absCoefs.reduce((a, b) => a + b, 0) || 1;

    const featureImportances: FeatureImportanceItem[] = FEATURE_KEYS.map(
      (key, idx) => ({
        featureKey: key,
        label: FEATURE_META[key].label,
        logisticCoef: Number(logisticModel.weights[idx].toFixed(4)),
        logisticAbsImportance: Number((absCoefs[idx] / sumAbsCoef).toFixed(4)),
        treeGiniImportance: Number(
          decisionTreeModel.featureImportances[idx].toFixed(4)
        ),
        forestGiniImportance: Number(
          randomForestModel.featureImportances[idx].toFixed(4)
        ),
        permutationImportance: permImportances[idx],
      })
    ).sort((a, b) => b.forestGiniImportance - a.forestGiniImportance);

    const totalDefaults = rows.filter((r) => r.label === 1).length;
    const trainDefaults = trainRows.filter((r) => r.y === 1).length;
    const testDefaults = testRows.filter((r) => r.y === 1).length;

    return {
      status: 'ready',
      config,
      trainedAt: new Date().toISOString(),
      datasetSummary: {
        totalRecords: rows.length,
        trainRecords: trainRows.length,
        testRecords: testRows.length,
        defaultRateOverall: Number((totalDefaults / rows.length).toFixed(4)),
        defaultRateTrain: Number((trainDefaults / trainRows.length).toFixed(4)),
        defaultRateTest: Number((testDefaults / testRows.length).toFixed(4)),
        missingImputedCount,
      },
      scaler,
      logisticModel,
      decisionTreeModel,
      randomForestModel,
      metrics: {
        logisticRegression: lrMetrics,
        decisionTree: dtMetrics,
        randomForest: rfMetrics,
      },
      featureImportances,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown training error';
    throw new Error(`ML training failed: ${message}`);
  }
}

export function computeEligibilityEstimate(params: {
  annualIncome: number;
  monthlyIncome: number;
  existingMonthlyEMI: number;
  requestedLoanAmount: number;
  requestedTenureYears: number;
  creditScore: number;
  ensembleProbability: number;
  riskCategory: 'Low Risk' | 'Medium Risk' | 'High Risk';
  pricing: PricingConfig;
}): LoanEligibilityEstimate {
  const {
    annualIncome,
    monthlyIncome,
    existingMonthlyEMI,
    requestedLoanAmount,
    requestedTenureYears,
    creditScore,
    ensembleProbability,
    riskCategory,
    pricing,
  } = params;

  const effMonthlyIncome = monthlyIncome > 0 ? monthlyIncome : annualIncome / 12;

  let minRate = pricing.baseRate + pricing.mediumRiskSpreadMin;
  let maxRate = pricing.baseRate + pricing.mediumRiskSpreadMax;
  let incomeMult = pricing.incomeMultiplierMed;

  if (riskCategory === 'Low Risk') {
    minRate = pricing.baseRate + pricing.lowRiskSpreadMin;
    maxRate = pricing.baseRate + pricing.lowRiskSpreadMax;
    incomeMult = pricing.incomeMultiplierLow;
  } else if (riskCategory === 'High Risk') {
    minRate = pricing.baseRate + pricing.highRiskSpreadMin;
    maxRate = pricing.baseRate + pricing.highRiskSpreadMax;
    incomeMult = pricing.incomeMultiplierHigh;
  }

  // Slight credit-score pricing adjustment within range
  if (creditScore >= 780) {
    minRate = Math.max(7.5, minRate - 0.35);
    maxRate = Math.max(minRate + 0.5, maxRate - 0.35);
  } else if (creditScore < 600) {
    minRate += 0.5;
    maxRate += 0.75;
  }

  const midRate = Number(((minRate + maxRate) / 2).toFixed(2));
  const tenure = Math.min(pricing.maxTenureYears, Math.max(1, requestedTenureYears));

  // Maximum affordable monthly EMI based on max DTI threshold
  const maxTotalEmiAllowed = effMonthlyIncome * (pricing.maxDtiForEligibility / 100);
  const availableMonthlyEmi = Math.max(0, maxTotalEmiAllowed - existingMonthlyEMI);

  // Convert available EMI to present-value loan capacity
  const r = midRate / 12 / 100;
  const n = Math.round(tenure * 12);
  const emiBasedMax =
    r > 0 ? availableMonthlyEmi * ((1 - Math.pow(1 + r, -n)) / r) : availableMonthlyEmi * n;

  const incomeBasedMax = annualIncome * incomeMult;
  const rawMaxLoan = Math.min(emiBasedMax, incomeBasedMax);
  const maxLoanAmount = Math.max(0, Math.round(rawMaxLoan / 10_000) * 10_000);

  const suggestedLoanAmount = Math.min(
    requestedLoanAmount,
    maxLoanAmount > 0 ? maxLoanAmount : 0
  );

  const estimatedMonthlyEMI = Math.round(
    calculateEMI(requestedLoanAmount, midRate, tenure)
  );
  const totalRepayment = Math.round(estimatedMonthlyEMI * n);
  const totalInterest = Math.max(0, totalRepayment - requestedLoanAmount);
  const projectedDTI = Number(
    (((existingMonthlyEMI + estimatedMonthlyEMI) / Math.max(1, effMonthlyIncome)) * 100).toFixed(1)
  );

  const affordabilityLabel: LoanEligibilityEstimate['affordabilityLabel'] =
    projectedDTI <= 30
      ? 'Comfortable'
      : projectedDTI <= 45
        ? 'Moderate'
        : projectedDTI <= 55
          ? 'Stretched'
          : 'High Burden';

  // Eligibility score derived directly from inverse default probability + DTI headroom
  const eligibilityScore = Math.round(
    Math.min(
      98,
      Math.max(
        6,
        (1 - ensembleProbability) * 82 +
          Math.max(0, (pricing.maxDtiForEligibility - projectedDTI) / pricing.maxDtiForEligibility) * 18
      )
    )
  );

  const eligible =
    riskCategory !== 'High Risk' &&
    maxLoanAmount >= Math.min(requestedLoanAmount * 0.5, 100_000) &&
    projectedDTI <= pricing.maxDtiForEligibility + 8;

  const suggestedTenureYears =
    projectedDTI > 48 && tenure < pricing.maxTenureYears
      ? Math.min(pricing.maxTenureYears, tenure + 2)
      : tenure;

  return {
    eligible,
    eligibilityScore,
    maxLoanAmount,
    suggestedLoanAmount: Math.round(suggestedLoanAmount / 5_000) * 5_000,
    suggestedTenureYears,
    estimatedInterestRateMin: Number(minRate.toFixed(2)),
    estimatedInterestRateMax: Number(maxRate.toFixed(2)),
    estimatedInterestRateMid: midRate,
    estimatedMonthlyEMI,
    totalRepayment,
    totalInterest,
    projectedDTI,
    affordabilityLabel,
  };
}

export function runComprehensivePrediction(
  pipeline: TrainedMLPipeline,
  input: {
    age?: number;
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
    repaymentHistoryScore?: number;
  },
  pricing: PricingConfig
): ComprehensivePrediction {
  const features = buildFeatureVector(input);

  const lr = explainLogisticPrediction(pipeline.logisticModel, features);
  const dt = traceDecisionTreePrediction(pipeline.decisionTreeModel, features);
  const rf = predictRandomForest(pipeline.randomForestModel, features);

  // Weighted ensemble probability favoring Random Forest & Logistic Regression stability
  const ensembleProbability = Number(
    (0.45 * rf.probability + 0.35 * lr.probability + 0.20 * dt.probability).toFixed(4)
  );
  const riskCategory = classifyRisk(ensembleProbability);

  const eligibility = computeEligibilityEstimate({
    annualIncome: features.annualIncome,
    monthlyIncome: input.monthlyIncome > 0 ? input.monthlyIncome : features.annualIncome / 12,
    existingMonthlyEMI: input.existingMonthlyEMI,
    requestedLoanAmount: features.loanAmount,
    requestedTenureYears: input.requestedTenureYears,
    creditScore: features.creditScore,
    ensembleProbability,
    riskCategory,
    pricing,
  });

  const factorsIncreasingRisk = lr.contributions.filter(
    (c) => c.direction === 'increases_risk'
  );
  const factorsReducingRisk = lr.contributions.filter(
    (c) => c.direction === 'reduces_risk'
  );

  const topUp = factorsIncreasingRisk[0];
  const topDown = factorsReducingRisk[0];

  const summaryParts: string[] = [
    `Ensemble default probability is ${(ensembleProbability * 100).toFixed(1)}% (${riskCategory}).`,
  ];
  if (topDown) {
    summaryParts.push(
      `Primary factor lowering risk: ${topDown.label} (${topDown.formattedValue}).`
    );
  }
  if (topUp) {
    summaryParts.push(
      `Primary factor elevating risk: ${topUp.label} (${topUp.formattedValue}).`
    );
  }
  summaryParts.push(
    `Estimated capacity for this profile is ${formatINRCompact(eligibility.maxLoanAmount)} (indicative only).`
  );

  return {
    features,
    logisticRegression: {
      modelName: 'Logistic Regression',
      probability: Number(lr.probability.toFixed(4)),
      predictedDefault: lr.predictedDefault,
      riskCategory: lr.riskCategory,
      logOdds: lr.logOdds,
      contributions: lr.contributions,
    },
    decisionTree: dt,
    randomForest: {
      ...rf,
      probability: Number(rf.probability.toFixed(4)),
    },
    ensembleProbability,
    riskCategory,
    eligibility,
    factorsIncreasingRisk,
    factorsReducingRisk,
    summaryText: summaryParts.join(' '),
  };
}
