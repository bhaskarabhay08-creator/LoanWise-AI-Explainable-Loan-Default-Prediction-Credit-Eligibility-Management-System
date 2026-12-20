import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  FilePlus2,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { type NavItem, SidebarShell } from '../components/SidebarShell';
import { classifyCustomerSegment } from '../data/defaultConfig';
import { type TrainedMLPipeline, runComprehensivePrediction } from '../ml/trainModels';
import type {
  CustomerProfile,
  LoanAssessmentRecord,
  PricingConfig,
  SegmentCriteria,
  TrainingConfig,
} from '../types';
import { AdminOverview } from './AdminOverview';
import { CustomerManagement } from './CustomerManagement';
import { CustomerSegmentation } from './CustomerSegmentation';
import { DefaultPredictionView } from './DefaultPredictionView';
import { ExplainableAIView } from './ExplainableAIView';
import { MLPerformanceView } from './MLPerformanceView';
import { NewLoanAssessment } from './NewLoanAssessment';
import { ReportsAnalytics } from './ReportsAnalytics';
import { SettingsView } from './SettingsView';

const ADMIN_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customer Management', icon: Users },
  { id: 'assessment', label: 'New Loan Assessment', icon: FilePlus2 },
  { id: 'prediction', label: 'Loan Default Prediction', icon: Activity },
  { id: 'segmentation', label: 'Customer Segmentation', icon: Layers },
  { id: 'xai', label: 'Explainable AI', icon: BrainCircuit },
  { id: 'performance', label: 'ML Model Performance', icon: BarChart3 },
  { id: 'reports', label: 'Reports & Analytics', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AdminPortalProps {
  staffName: string;
  staffEmail: string;
  customers: CustomerProfile[];
  assessments: LoanAssessmentRecord[];
  segments: SegmentCriteria[];
  pricing: PricingConfig;
  pipeline: TrainedMLPipeline;
  onAddCustomer: (c: CustomerProfile) => void;
  onUpdateCustomer: (c: CustomerProfile) => void;
  onDeleteCustomer: (id: string) => void;
  onSaveAssessment: (record: LoanAssessmentRecord) => void;
  onUpdateSegments: (next: SegmentCriteria[]) => void;
  onUpdatePricing: (next: PricingConfig) => void;
  onRetrainModels: (config: TrainingConfig) => void;
  onResetAllData: () => void;
  onLogout: () => void;
}

export function AdminPortal({
  staffName,
  staffEmail,
  customers,
  assessments,
  segments,
  pricing,
  pipeline,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onSaveAssessment,
  onUpdateSegments,
  onUpdatePricing,
  onRetrainModels,
  onResetAllData,
  onLogout,
}: AdminPortalProps) {
  const [activeNav, setActiveNav] = useState('overview');
  const [xaiCustomerId, setXaiCustomerId] = useState(customers[0]?.id ?? '');

  const enrichedCustomers = useMemo(() => {
    return customers.map((customer) => {
      const prediction = runComprehensivePrediction(
        pipeline,
        {
          age: customer.age,
          employmentType: customer.employmentType,
          employmentYears: customer.employmentYears,
          annualIncome: customer.annualIncome,
          monthlyIncome: customer.monthlyIncome,
          existingLoanAmount: customer.existingLoanAmount,
          existingMonthlyEMI: customer.existingMonthlyEMI,
          requestedLoanAmount: customer.requestedLoanAmount,
          requestedTenureYears: customer.requestedTenureYears,
          creditScore: customer.creditScore,
          repaymentHistory: customer.repaymentHistory,
          repaymentHistoryScore: customer.repaymentHistoryScore,
        },
        pricing
      );
      const segment = classifyCustomerSegment(customer, segments);
      return { customer, prediction, segment };
    });
  }, [customers, pipeline, pricing, segments]);

  const handleInspectXai = (id: string) => {
    setXaiCustomerId(id);
    setActiveNav('xai');
  };

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: 'Loan Default Prediction Dashboard',
      subtitle: 'Enterprise credit risk overview powered by explainable machine learning',
    },
    customers: {
      title: 'Customer Management',
      subtitle: 'Search, add, edit, and inspect synthetic customer profiles stored locally',
    },
    assessment: {
      title: 'New Loan Assessment',
      subtitle: 'Analyze loan applications with Logistic Regression, Decision Tree, and Random Forest',
    },
    prediction: {
      title: 'Loan Default Prediction Matrix',
      subtitle: 'Cross-model comparison across the active customer portfolio',
    },
    segmentation: {
      title: 'Customer Segmentation',
      subtitle: 'Configurable Silver, Gold, Platinum, and Diamond demo tiers',
    },
    xai: {
      title: 'Explainable AI (XAI)',
      subtitle: 'Feature contributions, Decision Tree paths, and permutation importance',
    },
    performance: {
      title: 'ML Model Performance',
      subtitle: 'Reproducible held-out metrics, confusion matrices, and ROC curves',
    },
    reports: {
      title: 'Reports & Analytics',
      subtitle: 'Structured risk, segmentation, and ML performance reports with CSV export',
    },
    settings: {
      title: 'System Pricing & Settings',
      subtitle: 'Configure indicative loan pricing assumptions and demo data state',
    },
  };

  const currentMeta = pageMeta[activeNav] ?? pageMeta.overview;

  return (
    <SidebarShell
      portalLabel="Bank Staff Portal"
      navItems={ADMIN_NAV}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      headerTitle={currentMeta.title}
      headerSubtitle={currentMeta.subtitle}
      userName={staffName}
      userMeta={staffEmail}
      onLogout={onLogout}
    >
      {activeNav === 'overview' && (
        <AdminOverview
          enrichedCustomers={enrichedCustomers}
          assessments={assessments}
          segments={segments}
          onNavigate={setActiveNav}
          onInspectCustomer={handleInspectXai}
        />
      )}

      {activeNav === 'customers' && (
        <CustomerManagement
          enrichedCustomers={enrichedCustomers}
          assessments={assessments}
          onAddCustomer={onAddCustomer}
          onUpdateCustomer={onUpdateCustomer}
          onDeleteCustomer={onDeleteCustomer}
          onExplainCustomer={handleInspectXai}
        />
      )}

      {activeNav === 'assessment' && (
        <NewLoanAssessment
          customers={customers}
          pipeline={pipeline}
          pricing={pricing}
          segments={segments}
          reviewerName={staffName}
          onSaveAssessment={onSaveAssessment}
        />
      )}

      {activeNav === 'prediction' && (
        <DefaultPredictionView
          enrichedCustomers={enrichedCustomers}
          onExplainCustomer={handleInspectXai}
        />
      )}

      {activeNav === 'segmentation' && (
        <CustomerSegmentation
          enrichedCustomers={enrichedCustomers}
          segments={segments}
          onUpdateSegments={onUpdateSegments}
        />
      )}

      {activeNav === 'xai' && (
        <ExplainableAIView
          pipeline={pipeline}
          enrichedCustomers={enrichedCustomers}
          selectedCustomerId={xaiCustomerId}
          onSelectCustomer={setXaiCustomerId}
        />
      )}

      {activeNav === 'performance' && (
        <MLPerformanceView pipeline={pipeline} onRetrain={onRetrainModels} />
      )}

      {activeNav === 'reports' && (
        <ReportsAnalytics
          enrichedCustomers={enrichedCustomers}
          assessments={assessments}
          segments={segments}
          pipeline={pipeline}
          reviewerName={staffName}
        />
      )}

      {activeNav === 'settings' && (
        <SettingsView
          pricing={pricing}
          onUpdatePricing={onUpdatePricing}
          onResetAllData={onResetAllData}
        />
      )}
    </SidebarShell>
  );
}
