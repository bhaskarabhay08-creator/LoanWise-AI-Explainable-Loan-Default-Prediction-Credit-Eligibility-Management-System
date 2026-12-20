import { useMemo, useState } from 'react';
import { AdminPortal } from './admin/AdminPortal';
import { CustomerPortal } from './customer/CustomerPortal';
import {
  DEFAULT_PRICING_CONFIG,
  DEFAULT_SEGMENT_CRITERIA,
  DEFAULT_TRAINING_CONFIG,
} from './data/defaultConfig';
import { INITIAL_CUSTOMERS } from './data/demoCustomers';
import { trainAllModels } from './ml/trainModels';
import { LandingLoginPage } from './pages/LandingLoginPage';
import type {
  AuthSession,
  CustomerProfile,
  LoanAssessmentRecord,
  PricingConfig,
  SegmentCriteria,
  TrainingConfig,
} from './types';
import { storage } from './utils/storage';

export default function App() {
  const [customers, setCustomers] = useState<CustomerProfile[]>(() =>
    storage.loadCustomers(INITIAL_CUSTOMERS)
  );
  const [assessments, setAssessments] = useState<LoanAssessmentRecord[]>(() =>
    storage.loadAssessments([])
  );
  const [segments, setSegments] = useState<SegmentCriteria[]>(() =>
    storage.loadSegments(DEFAULT_SEGMENT_CRITERIA)
  );
  const [pricing, setPricing] = useState<PricingConfig>(() =>
    storage.loadPricing(DEFAULT_PRICING_CONFIG)
  );
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>(() =>
    storage.loadTrainingConfig(DEFAULT_TRAINING_CONFIG)
  );
  const [session, setSession] = useState<AuthSession | null>(() =>
    storage.loadSession()
  );

  // Train all 3 JavaScript ML models deterministically on boot and on retrain
  const pipelineState = useMemo(() => {
    try {
      return { pipeline: trainAllModels(trainingConfig), error: null as string | null };
    } catch (err) {
      return {
        pipeline: null,
        error: err instanceof Error ? err.message : 'Model training failed.',
      };
    }
  }, [trainingConfig]);

  const handleCustomerLogin = (accountNumber: string) => {
    const next: AuthSession = {
      role: 'customer',
      accountNumber,
      loggedInAt: new Date().toISOString(),
    };
    setSession(next);
    storage.saveSession(next);
  };

  const handleStaffLogin = (staff: { name: string; email: string; username: string }) => {
    const next: AuthSession = {
      role: 'staff',
      staffName: staff.name,
      staffEmail: staff.email,
      staffUsername: staff.username,
      loggedInAt: new Date().toISOString(),
    };
    setSession(next);
    storage.saveSession(next);
  };

  const handleLogout = () => {
    setSession(null);
    storage.saveSession(null);
  };

  const handleAddCustomer = (profile: CustomerProfile) => {
    const next = [profile, ...customers];
    setCustomers(next);
    storage.saveCustomers(next);
  };

  const handleUpdateCustomer = (profile: CustomerProfile) => {
    const next = customers.map((c) => (c.id === profile.id ? profile : c));
    setCustomers(next);
    storage.saveCustomers(next);
  };

  const handleDeleteCustomer = (id: string) => {
    const next = customers.filter((c) => c.id !== id);
    setCustomers(next);
    storage.saveCustomers(next);
  };

  const handleSaveAssessment = (record: LoanAssessmentRecord) => {
    const nextAssessments = [record, ...assessments];
    setAssessments(nextAssessments);
    storage.saveAssessments(nextAssessments);

    // If account exists in customer list, update lastAssessedAt
    const exists = customers.some((c) => c.accountNumber === record.accountNumber);
    if (exists) {
      const nextCustomers = customers.map((c) =>
        c.accountNumber === record.accountNumber
          ? { ...c, lastAssessedAt: record.createdAt }
          : c
      );
      setCustomers(nextCustomers);
      storage.saveCustomers(nextCustomers);
    }
  };

  const handleUpdateSegments = (next: SegmentCriteria[]) => {
    setSegments(next);
    storage.saveSegments(next);
  };

  const handleUpdatePricing = (next: PricingConfig) => {
    setPricing(next);
    storage.savePricing(next);
  };

  const handleRetrainModels = (nextConfig: TrainingConfig) => {
    setTrainingConfig(nextConfig);
    storage.saveTrainingConfig(nextConfig);
  };

  const handleResetAllData = () => {
    storage.clearAllDemoData();
    setCustomers(INITIAL_CUSTOMERS);
    setAssessments([]);
    setSegments(DEFAULT_SEGMENT_CRITERIA);
    setPricing(DEFAULT_PRICING_CONFIG);
    setTrainingConfig(DEFAULT_TRAINING_CONFIG);
  };

  if (pipelineState.error || !pipelineState.pipeline) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] p-6">
        <div className="bg-white border border-slate-200 rounded-lg p-8 max-w-md w-full text-center space-y-4">
          <h1 className="text-lg font-bold text-[#142B4A]">ML Engine Initialization Error</h1>
          <p className="text-sm text-slate-600">
            {pipelineState.error ?? 'Could not train client-side models.'}
          </p>
          <button
            type="button"
            onClick={() => handleRetrainModels(DEFAULT_TRAINING_CONFIG)}
            className="px-4 py-2 bg-[#142B4A] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            Retry With Default Seed
          </button>
        </div>
      </div>
    );
  }

  const pipeline = pipelineState.pipeline;

  if (!session) {
    return (
      <LandingLoginPage
        customers={customers}
        onCustomerLogin={handleCustomerLogin}
        onStaffLogin={handleStaffLogin}
      />
    );
  }

  if (session.role === 'customer') {
    const activeCustomer =
      customers.find((c) => c.accountNumber === session.accountNumber) ?? customers[0];
    if (!activeCustomer) {
      handleLogout();
      return null;
    }
    return (
      <CustomerPortal
        customer={activeCustomer}
        pipeline={pipeline}
        pricing={pricing}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <AdminPortal
      staffName={session.staffName ?? 'Ananya Deshmukh'}
      staffEmail={session.staffEmail ?? 'staff@loanwise-demo.in'}
      customers={customers}
      assessments={assessments}
      segments={segments}
      pricing={pricing}
      pipeline={pipeline}
      onAddCustomer={handleAddCustomer}
      onUpdateCustomer={handleUpdateCustomer}
      onDeleteCustomer={handleDeleteCustomer}
      onSaveAssessment={handleSaveAssessment}
      onUpdateSegments={handleUpdateSegments}
      onUpdatePricing={handleUpdatePricing}
      onRetrainModels={handleRetrainModels}
      onResetAllData={handleResetAllData}
      onLogout={handleLogout}
    />
  );
}
