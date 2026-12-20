import type { FeatureContribution, FeatureVector } from '../types';
import { classifyRisk } from './evaluation';
import {
  FEATURE_KEYS,
  FEATURE_META,
  type DatasetRow,
  type ScalerParams,
  standardizeRow,
  vectorToArray,
} from './preprocessing';

function sigmoid(z: number): number {
  const clamped = Math.max(-30, Math.min(30, z));
  return 1 / (1 + Math.exp(-clamped));
}

export interface LogisticRegressionModel {
  weights: number[]; // standardized coefficients
  bias: number;
  lossHistory: number[];
  trained: boolean;
  scaler: ScalerParams;
}

export function trainLogisticRegression(
  trainRows: DatasetRow[],
  scaler: ScalerParams,
  options: { learningRate: number; epochs: number; lambda: number }
): LogisticRegressionModel {
  const n = trainRows.length;
  const p = FEATURE_KEYS.length;
  const weights = new Array(p).fill(0);
  let bias = 0;
  const lossHistory: number[] = [];

  if (n === 0) {
    return { weights, bias, lossHistory, trained: false, scaler };
  }

  const { learningRate, epochs, lambda } = options;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array(p).fill(0);
    let gradB = 0;
    let loss = 0;

    for (let i = 0; i < n; i++) {
      const zVec = trainRows[i].z;
      const y = trainRows[i].y;

      let logit = bias;
      for (let j = 0; j < p; j++) {
        logit += weights[j] * zVec[j];
      }
      const prob = sigmoid(logit);
      const eps = 1e-9;
      loss += -(y * Math.log(prob + eps) + (1 - y) * Math.log(1 - prob + eps));

      const err = prob - y;
      gradB += err;
      for (let j = 0; j < p; j++) {
        gradW[j] += err * zVec[j];
      }
    }

    bias -= (learningRate * gradB) / n;
    for (let j = 0; j < p; j++) {
      const reg = (lambda * weights[j]) / n;
      weights[j] -= learningRate * (gradW[j] / n + reg);
    }

    if (epoch % Math.max(1, Math.floor(epochs / 20)) === 0 || epoch === epochs - 1) {
      const l2Penalty =
        (lambda / (2 * n)) * weights.reduce((acc, w) => acc + w * w, 0);
      lossHistory.push(Number((loss / n + l2Penalty).toFixed(4)));
    }
  }

  return { weights, bias, lossHistory, trained: true, scaler };
}

export function predictLogisticProbaFromStandardized(
  model: LogisticRegressionModel,
  z: number[]
): number {
  let logit = model.bias;
  for (let j = 0; j < model.weights.length; j++) {
    logit += model.weights[j] * z[j];
  }
  return sigmoid(logit);
}

export function explainLogisticPrediction(
  model: LogisticRegressionModel,
  vec: FeatureVector
): {
  probability: number;
  logOdds: number;
  predictedDefault: 0 | 1;
  riskCategory: ReturnType<typeof classifyRisk>;
  contributions: FeatureContribution[];
} {
  const x = vectorToArray(vec);
  const z = standardizeRow(x, model.scaler);

  let logOdds = model.bias;
  const contributions: FeatureContribution[] = [];

  for (let j = 0; j < FEATURE_KEYS.length; j++) {
    const key = FEATURE_KEYS[j];
    const meta = FEATURE_META[key];
    const rawValue = x[j];
    const contribution = model.weights[j] * z[j]; // exact additive log-odds contribution
    logOdds += contribution;

    const increasesRisk = contribution > 0;
    let explanation: string;
    if (increasesRisk) {
      explanation = `${meta.label} (${meta.format(rawValue)}) increases predicted default log-odds by +${Math.abs(contribution).toFixed(2)}.`;
    } else {
      explanation = `${meta.label} (${meta.format(rawValue)}) reduces predicted default log-odds by -${Math.abs(contribution).toFixed(2)}.`;
    }

    contributions.push({
      featureKey: key,
      label: meta.label,
      rawValue,
      formattedValue: meta.format(rawValue),
      contribution: Number(contribution.toFixed(4)),
      direction: increasesRisk ? 'increases_risk' : 'reduces_risk',
      explanation,
    });
  }

  contributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  const probability = sigmoid(logOdds);
  const predictedDefault: 0 | 1 = probability >= 0.5 ? 1 : 0;

  return {
    probability,
    logOdds: Number(logOdds.toFixed(4)),
    predictedDefault,
    riskCategory: classifyRisk(probability),
    contributions,
  };
}
