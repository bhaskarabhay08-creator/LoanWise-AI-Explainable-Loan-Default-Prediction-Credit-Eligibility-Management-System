import type {
  AuthSession,
  CustomerProfile,
  LoanAssessmentRecord,
  PricingConfig,
  SegmentCriteria,
  TrainingConfig,
} from '../types';

const KEYS = {
  customers: 'loanwise_ai_customers_v1',
  assessments: 'loanwise_ai_assessments_v1',
  segments: 'loanwise_ai_segments_v1',
  pricing: 'loanwise_ai_pricing_v1',
  trainingConfig: 'loanwise_ai_training_config_v1',
  session: 'loanwise_ai_session_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storage = {
  loadCustomers: (fallback: CustomerProfile[]) => safeRead<CustomerProfile[]>(KEYS.customers, fallback),
  saveCustomers: (customers: CustomerProfile[]) => safeWrite(KEYS.customers, customers),

  loadAssessments: (fallback: LoanAssessmentRecord[]) =>
    safeRead<LoanAssessmentRecord[]>(KEYS.assessments, fallback),
  saveAssessments: (assessments: LoanAssessmentRecord[]) => safeWrite(KEYS.assessments, assessments),

  loadSegments: (fallback: SegmentCriteria[]) => safeRead<SegmentCriteria[]>(KEYS.segments, fallback),
  saveSegments: (segments: SegmentCriteria[]) => safeWrite(KEYS.segments, segments),

  loadPricing: (fallback: PricingConfig) => safeRead<PricingConfig>(KEYS.pricing, fallback),
  savePricing: (pricing: PricingConfig) => safeWrite(KEYS.pricing, pricing),

  loadTrainingConfig: (fallback: TrainingConfig) =>
    safeRead<TrainingConfig>(KEYS.trainingConfig, fallback),
  saveTrainingConfig: (config: TrainingConfig) => safeWrite(KEYS.trainingConfig, config),

  loadSession: () => safeRead<AuthSession | null>(KEYS.session, null),
  saveSession: (session: AuthSession | null) => {
    try {
      if (session === null) {
        localStorage.removeItem(KEYS.session);
      } else {
        localStorage.setItem(KEYS.session, JSON.stringify(session));
      }
    } catch {
      // ignore
    }
  },

  clearAllDemoData: () => {
    Object.values(KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
  },
};
