import type { ConfusionMatrix, ModelEvaluationMetrics, RiskCategory, RocPoint } from '../types';

export function classifyRisk(probability: number): RiskCategory {
  if (probability < 0.30) return 'Low Risk';
  if (probability < 0.60) return 'Medium Risk';
  return 'High Risk';
}

export function computeConfusionMatrix(
  yTrue: (0 | 1)[],
  yPred: (0 | 1)[]
): ConfusionMatrix {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (let i = 0; i < yTrue.length; i++) {
    if (yTrue[i] === 1 && yPred[i] === 1) tp++;
    else if (yTrue[i] === 0 && yPred[i] === 1) fp++;
    else if (yTrue[i] === 0 && yPred[i] === 0) tn++;
    else fn++;
  }

  return { tp, fp, tn, fn };
}

export function computeRocAndAuc(
  yTrue: (0 | 1)[],
  yProb: number[]
): { rocCurve: RocPoint[]; auc: number } {
  const totalPos = yTrue.filter((y) => y === 1).length;
  const totalNeg = yTrue.length - totalPos;
  if (totalPos === 0 || totalNeg === 0) {
    return {
      rocCurve: [
        { threshold: 1, fpr: 0, tpr: 0 },
        { threshold: 0, fpr: 1, tpr: 1 },
      ],
      auc: 0.5,
    };
  }

  const rocCurve: RocPoint[] = [];
  const steps = 40;
  for (let s = steps; s >= 0; s--) {
    const threshold = s / steps;
    let tp = 0;
    let fp = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yProb[i] >= threshold) {
        if (yTrue[i] === 1) tp++;
        else fp++;
      }
    }
    rocCurve.push({
      threshold: Number(threshold.toFixed(2)),
      fpr: Number((fp / totalNeg).toFixed(4)),
      tpr: Number((tp / totalPos).toFixed(4)),
    });
  }

  // Sort by ascending FPR for trapezoidal AUC
  const sorted = rocCurve.slice().sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);
  let auc = 0;
  for (let i = 1; i < sorted.length; i++) {
    const dx = sorted[i].fpr - sorted[i - 1].fpr;
    const avgY = (sorted[i].tpr + sorted[i - 1].tpr) / 2;
    auc += dx * avgY;
  }

  return { rocCurve: sorted, auc: Number(Math.min(1, Math.max(0, auc)).toFixed(4)) };
}

export function evaluateModel(
  modelName: 'Logistic Regression' | 'Decision Tree' | 'Random Forest',
  yTrue: (0 | 1)[],
  yProb: number[],
  trainingTimeMs: number,
  threshold = 0.5
): ModelEvaluationMetrics {
  const yPred: (0 | 1)[] = yProb.map((p) => (p >= threshold ? 1 : 0));
  const cm = computeConfusionMatrix(yTrue, yPred);
  const total = Math.max(1, cm.tp + cm.fp + cm.tn + cm.fn);
  const accuracy = (cm.tp + cm.tn) / total;
  const precision = cm.tp + cm.fp > 0 ? cm.tp / (cm.tp + cm.fp) : 0;
  const recall = cm.tp + cm.fn > 0 ? cm.tp / (cm.tp + cm.fn) : 0;
  const f1Score =
    precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  const { rocCurve, auc } = computeRocAndAuc(yTrue, yProb);

  return {
    modelName,
    trained: true,
    accuracy: Number(accuracy.toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1Score: Number(f1Score.toFixed(4)),
    auc,
    confusionMatrix: cm,
    rocCurve,
    trainingTimeMs: Number(trainingTimeMs.toFixed(1)),
    testSampleCount: yTrue.length,
  };
}
