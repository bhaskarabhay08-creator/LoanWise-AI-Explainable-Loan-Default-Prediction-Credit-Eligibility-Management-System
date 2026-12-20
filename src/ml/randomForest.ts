import type { FeatureVector } from '../types';
import { SeededRandom } from '../utils/seededRandom';
import {
  type DecisionTreeModel,
  predictDecisionTreeProba,
  trainDecisionTree,
} from './decisionTree';
import { classifyRisk } from './evaluation';
import { FEATURE_KEYS, type DatasetRow, vectorToArray } from './preprocessing';

export interface RandomForestModel {
  trees: DecisionTreeModel[];
  numTrees: number;
  maxDepth: number;
  featureImportances: number[]; // mean Gini feature importance across trees
  permutationImportances: number[]; // drop in accuracy on held-out test set
  trained: boolean;
}

export function trainRandomForest(
  trainRows: DatasetRow[],
  options: {
    numTrees: number;
    maxDepth: number;
    minSamplesSplit: number;
    seed: number;
  }
): RandomForestModel {
  const numFeatures = FEATURE_KEYS.length;
  if (trainRows.length === 0 || options.numTrees <= 0) {
    return {
      trees: [],
      numTrees: 0,
      maxDepth: options.maxDepth,
      featureImportances: new Array(numFeatures).fill(0),
      permutationImportances: new Array(numFeatures).fill(0),
      trained: false,
    };
  }

  const rng = new SeededRandom(options.seed + 777);
  const maxFeatures = Math.max(2, Math.round(Math.sqrt(numFeatures)));
  const trees: DecisionTreeModel[] = [];
  const aggImportances = new Array(numFeatures).fill(0);

  for (let t = 0; t < options.numTrees; t++) {
    // Bootstrap sample with replacement
    const sample: DatasetRow[] = [];
    for (let i = 0; i < trainRows.length; i++) {
      sample.push(trainRows[rng.nextInt(0, trainRows.length - 1)]);
    }

    const tree = trainDecisionTree(sample, {
      maxDepth: options.maxDepth,
      minSamplesSplit: options.minSamplesSplit,
      maxFeatures,
      rng,
    });
    trees.push(tree);
    for (let j = 0; j < numFeatures; j++) {
      aggImportances[j] += tree.featureImportances[j];
    }
  }

  const featureImportances = aggImportances.map((v) => v / trees.length);

  return {
    trees,
    numTrees: trees.length,
    maxDepth: options.maxDepth,
    featureImportances,
    permutationImportances: new Array(numFeatures).fill(0),
    trained: true,
  };
}

export function predictRandomForestProbaFromArray(
  model: RandomForestModel,
  x: number[]
): { probability: number; treeVotesDefault: number; treeProbabilities: number[] } {
  if (model.trees.length === 0) {
    return { probability: 0.5, treeVotesDefault: 0, treeProbabilities: [] };
  }

  let sum = 0;
  let votes = 0;
  const probs: number[] = [];

  for (const tree of model.trees) {
    const p = predictDecisionTreeProba(tree, x);
    sum += p;
    if (p >= 0.5) votes++;
    probs.push(Number(p.toFixed(3)));
  }

  return {
    probability: sum / model.trees.length,
    treeVotesDefault: votes,
    treeProbabilities: probs,
  };
}

export function predictRandomForest(
  model: RandomForestModel,
  vec: FeatureVector
) {
  const x = vectorToArray(vec);
  const res = predictRandomForestProbaFromArray(model, x);
  return {
    modelName: 'Random Forest' as const,
    probability: res.probability,
    predictedDefault: (res.probability >= 0.5 ? 1 : 0) as 0 | 1,
    riskCategory: classifyRisk(res.probability),
    treeVotesDefault: res.treeVotesDefault,
    totalTrees: model.numTrees,
    treeProbabilities: res.treeProbabilities,
  };
}

/**
 * Computes real Permutation Feature Importance on the held-out test set:
 * measures how much model accuracy drops when each feature column is randomly shuffled.
 */
export function computePermutationImportance(
  model: RandomForestModel,
  testRows: DatasetRow[],
  seed: number
): number[] {
  const numFeatures = FEATURE_KEYS.length;
  if (!model.trained || testRows.length === 0) {
    return new Array(numFeatures).fill(0);
  }

  const rng = new SeededRandom(seed + 999);

  const calcAccuracy = (rows: DatasetRow[]): number => {
    let correct = 0;
    for (const r of rows) {
      const p = predictRandomForestProbaFromArray(model, r.x).probability;
      const pred: 0 | 1 = p >= 0.5 ? 1 : 0;
      if (pred === r.y) correct++;
    }
    return correct / rows.length;
  };

  const baselineAcc = calcAccuracy(testRows);
  const drops: number[] = [];

  for (let j = 0; j < numFeatures; j++) {
    const colValues = rng.shuffle(testRows.map((r) => r.x[j]));
    const permuted: DatasetRow[] = testRows.map((r, i) => {
      const copyX = r.x.slice();
      copyX[j] = colValues[i];
      return { x: copyX, z: r.z, y: r.y };
    });
    const permAcc = calcAccuracy(permuted);
    drops.push(Number(Math.max(0, baselineAcc - permAcc).toFixed(4)));
  }

  model.permutationImportances = drops;
  return drops;
}
