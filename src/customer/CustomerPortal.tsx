import { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  CreditCard,
  Info,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { type NavItem, SidebarShell } from '../components/SidebarShell';
import { type TrainedMLPipeline, runComprehensivePrediction } from '../ml/trainModels';
import type { CustomerProfile, PricingConfig } from '../types';
import { CustomerCalculator } from './CustomerCalculator';
import { CustomerCreditProfile } from './CustomerCreditProfile';
import { CustomerOverview } from './CustomerOverview';

const CUSTOMER_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'eligibility', label: 'Loan Eligibility', icon: CheckCircle2 },
  { id: 'calculator', label: 'Loan Calculator', icon: Calculator },
  { id: 'profile', label: 'Credit Profile', icon: CreditCard },
  { id: 'disclaimer', label: 'Disclaimer', icon: Info },
];

interface CustomerPortalProps {
  customer: CustomerProfile;
  pipeline: TrainedMLPipeline;
  pricing: PricingConfig;
  onLogout: () => void;
}

export function CustomerPortal({
  customer,
  pipeline,
  pricing,
  onLogout,
}: CustomerPortalProps) {
  const [activeNav, setActiveNav] = useState('overview');

  const prediction = useMemo(
    () =>
      runComprehensivePrediction(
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
      ),
    [customer, pipeline, pricing]
  );

  const metaByTab: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: `Welcome, ${customer.name}`,
      subtitle: 'Explainable loan eligibility & default risk overview for your demo account',
    },
    eligibility: {
      title: 'Loan Eligibility Assessment',
      subtitle: 'Estimated maximum borrowing capacity and Decision Tree explanation',
    },
    calculator: {
      title: 'Interactive What-If Loan Calculator',
      subtitle: 'Simulate EMI, repayment schedules, and live ML default risk changes',
    },
    profile: {
      title: 'Customer Credit Profile',
      subtitle: 'Synthetic credit score breakdown, repayment history, and financial obligations',
    },
    disclaimer: {
      title: 'System Scope & Disclaimer',
      subtitle: 'Important notes regarding synthetic data, ML limitations, and educational use',
    },
  };

  const currentMeta = metaByTab[activeNav] ?? metaByTab.overview;

  return (
    <SidebarShell
      portalLabel="Public Customer Portal"
      navItems={CUSTOMER_NAV}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      headerTitle={currentMeta.title}
      headerSubtitle={currentMeta.subtitle}
      userName={customer.name}
      userMeta={`Acct ${customer.accountNumber}`}
      onLogout={onLogout}
    >
      {(activeNav === 'overview' || activeNav === 'eligibility') && (
        <CustomerOverview
          customer={customer}
          prediction={prediction}
          pricing={pricing}
          showEligibilityFocus={activeNav === 'eligibility'}
          onNavigateCalculator={() => setActiveNav('calculator')}
          onNavigateProfile={() => setActiveNav('profile')}
        />
      )}

      {activeNav === 'calculator' && (
        <CustomerCalculator
          customer={customer}
          pipeline={pipeline}
          pricing={pricing}
        />
      )}

      {activeNav === 'profile' && (
        <CustomerCreditProfile customer={customer} prediction={prediction} />
      )}

      {activeNav === 'disclaimer' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 max-w-[820px] space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#142B4A] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-[#142B4A]">
                Decision-Support Demonstration Only
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                LoanWise AI is an educational AI/ML demonstration showcasing client-side Logistic Regression, CART Decision Tree, and Random Forest models for explainable credit risk assessment.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
            <p>
              <strong>No Loan Guarantee or Auto-Sanction:</strong> Estimated loan amounts, interest-rate ranges, and risk labels are purely indicative. The system never guarantees approval or automatically rejects a real borrower.
            </p>
            <p>
              <strong>Synthetic Credit Scores:</strong> Demo credit scores (300–900) are synthetic project figures and are not official CIBIL, Experian, Equifax, or CRIF bureau reports.
            </p>
            <p>
              <strong>Local Browser Processing:</strong> No backend database, LLM, or external API receives your input. Changes persist strictly inside your browser&apos;s LocalStorage.
            </p>
            <p className="text-xs text-slate-500 pt-2">{pricing.disclaimerNote}</p>
          </div>
        </div>
      )}
    </SidebarShell>
  );
}
