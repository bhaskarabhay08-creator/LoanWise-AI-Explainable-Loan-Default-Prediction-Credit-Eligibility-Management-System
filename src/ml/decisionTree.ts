import type {
  DecisionPathStep,
  DecisionTreePrediction,
  FeatureVector,
} from '../types';
import { SeededRandom } from '../utils/seededRandom';
import { classifyRisk } from './evaluation';
import {
  FEATURE_KEYS,
  FEATURE_META,
  type DatasetRow,
  vectorToArray,
} from './preprocessing';

export interface TreeNode {
  id: number;
  isLeaf: boolean;
  samples: number;
  posCount: number;
  defaultRate: number;
  gini: number;
  // Split metadata for internal nodes
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
  gain?: number;
}

export interface DecisionTreeModel {
  root: TreeNode | null;
  maxDepth: number;
  minSamplesSplit: number;
  featureImportances: number[]; // normalized Gini importances summing to 1
  nodeCount: number;
  trained: boolean;
}

function giniImpurity(pos: number, total: number): number {
  if (total === 0) return 0;
  const p = pos / total;
  return 1 - p * p - (1 - p) * (1 - p);
}

function findBestSplit(
  rows: DatasetRow[],
  featureIndices: number[]
): { featureIndex: number; threshold: number; gain: number; left: DatasetRow[]; right: DatasetRow[] } | null {
  const n = rows.length;
  const totalPos = rows.reduce((acc, r) => acc + r.y, 0);
  const parentGini = giniImpurity(totalPos, n);
  if (parentGini === 0) return null;

  let bestGain = 1e-6;
  let bestFeature = -1;
  let bestThreshold = 0;

  for (const fIdx of featureIndices) {
    const vals = rows.map((r) => r.x[fIdx]).sort((a, b) => a - b);
    const minV = vals[0];
    const maxV = vals[vals.length - 1];
    if (minV === maxV) continue;

    // Sample up to 14 candidate quantile thresholds for fast accurate splits
    const numCandidates = Math.min(14, vals.length - 1);
    const seen = new Set<number>();

    for (let c = 1; c <= numCandidates; c++) {
      const qIdx = Math.floor((c / (numCandidates + 1)) * (vals.length - 1));
      const threshold = vals[qIdx];
      if (seen.has(threshold)) continue;
      seen.add(threshold);

      let leftTotal = 0;
      let leftPos = 0;
      let rightTotal = 0;
      let rightPos = 0;

      for (let i = 0; i < n; i++) {
        if (rows[i].x[fIdx] <= threshold) {
          leftTotal++;
          leftPos += rows[i].y;
        } else {
          rightTotal++;
          rightPos += rows[i].y;
        }
      }

      if (leftTotal < 4 || rightTotal < 4) continue;

      const leftGini = giniImpurity(leftPos, leftTotal);
      const rightGini = giniImpurity(rightPos, rightTotal);
      const weightedGini = (leftTotal / n) * leftGini + (rightTotal / n) * rightGini;
      const gain = parentGini - weightedGini;

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = fIdx;
        bestThreshold = threshold;
      }
    }
  }

  if (bestFeature === -1) return null;

  const left: DatasetRow[] = [];
  const right: DatasetRow[] = [];
  for (const r of rows) {
    if (r.x[bestFeature] <= bestThreshold) left.push(r);
    else right.push(r);
  }

  return {
    featureIndex: bestFeature,
    threshold: bestThreshold,
    gain: bestGain,
    left,
    right,
  };
}

export function trainDecisionTree(
  trainRows: DatasetRow[],
  options: {
    maxDepth: number;
    minSamplesSplit: number;
    maxFeatures?: number;
    rng?: SeededRandom;
  }
): DecisionTreeModel {
  const numFeatures = FEATURE_KEYS.length;
  const rawImportances = new Array(numFeatures).fill(0);
  let nextNodeId = 1;

  if (trainRows.length === 0) {
    return {
      root: null,
      maxDepth: options.maxDepth,
      minSamplesSplit: options.minSamplesSplit,
      featureImportances: new Array(numFeatures).fill(0),
      nodeCount: 0,
      trained: false,
    };
  }

  const allFeatureIndices = Array.from({ length: numFeatures }, (_, i) => i);

  function buildNode(rows: DatasetRow[], depth: number): TreeNode {
    const id = nextNodeId++;
    const samples = rows.length;
    const posCount = rows.reduce((acc, r) => acc + r.y, 0);
    const defaultRate = samples > 0 ? posCount / samples : 0;
    const gini = giniImpurity(posCount, samples);

    if (
      depth >= options.maxDepth ||
      samples < options.minSamplesSplit ||
      gini === 0
    ) {
      return { id, isLeaf: true, samples, posCount, defaultRate, gini };
    }

    let candidateFeatures = allFeatureIndices;
    if (options.maxFeatures && options.maxFeatures < numFeatures && options.rng) {
      candidateFeatures = options.rng
        .shuffle(allFeatureIndices)
        .slice(0, options.maxFeatures);
    }

    const split = findBestSplit(rows, candidateFeatures);
    if (!split) {
      return { id, isLeaf: true, samples, posCount, defaultRate, gini };
    }

    // Accumulate weighted Gini decrease for feature importance
    rawImportances[split.featureIndex] += samples * split.gain;

    const leftNode = buildNode(split.left, depth + 1);
    const rightNode = buildNode(split.right, depth + 1);

    return {
      id,
      isLeaf: false,
      samples,
      posCount,
      defaultRate,
      gini,
      featureIndex: split.featureIndex,
      threshold: split.threshold,
      gain: split.gain,
      left: leftNode,
      right: rightNode,
    };
  }

  const root = buildNode(trainRows, 0);
  const sumImp = rawImportances.reduce((a, b) => a + b, 0);
  const featureImportances =
    sumImp > 0
      ? rawImportances.map((v) => v / sumImp)
      : new Array(numFeatures).fill(1 / numFeatures);

  return {
    root,
    maxDepth: options.maxDepth,
    minSamplesSplit: options.minSamplesSplit,
    featureImportances,
    nodeCount: nextNodeId - 1,
    trained: true,
  };
}

export function predictDecisionTreeProba(
  model: DecisionTreeModel,
  x: number[]
): number {
  let node = model.root;
  if (!node) return 0.5;
  while (!node.isLeaf && node.featureIndex !== undefined && node.threshold !== undefined) {
    node = x[node.featureIndex] <= node.threshold ? node.left! : node.right!;
  }
  return node.defaultRate;
}

export function traceDecisionTreePrediction(
  model: DecisionTreeModel,
  vec: FeatureVector
): DecisionTreePrediction {
  const x = vectorToArray(vec);
  const path: DecisionPathStep[] = [];
  let node = model.root;

  if (!node) {
    return {
      probability: 0.5,
      predictedDefault: 0,
      riskCategory: 'Medium Risk',
      path: [],
      leafSamples: 0,
      leafDefaultRate: 0.5,
    };
  }

  while (!node.isLeaf && node.featureIndex !== undefined && node.threshold !== undefined) {
    const fIdx: number = node.featureIndex;
    const threshold: number = node.threshold;
    const fKey = FEATURE_KEYS[fIdx];
    const meta = FEATURE_META[fKey];
    const actualValue: number = x[fIdx];
    const wentLeft: boolean = actualValue <= threshold;

    path.push({
      nodeId: node.id,
      featureKey: fKey,
      featureLabel: meta.label,
      threshold,
      formattedThreshold: meta.format(threshold),
      actualValue,
      formattedActual: meta.format(actualValue),
      operator: wentLeft ? '<=' : '>',
      wentLeft,
      samplesAtNode: node.samples,
      defaultRateAtNode: node.defaultRate,
      gini: Number(node.gini.toFixed(3)),
    });

    node = wentLeft ? node.left! : node.right!;
  }

  const probability = node.defaultRate;
  return {
    probability,
    predictedDefault: probability >= 0.5 ? 1 : 0,
    riskCategory: classifyRisk(probability),
    path,
    leafSamples: node.samples,
    leafDefaultRate: node.defaultRate,
  };
}
