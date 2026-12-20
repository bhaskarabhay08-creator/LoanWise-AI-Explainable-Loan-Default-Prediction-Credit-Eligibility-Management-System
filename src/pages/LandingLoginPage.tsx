import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BankingHeroIllustration, LoanWiseLogo } from '../components/BrandMarks';
import { DEMO_STAFF_ACCOUNTS } from '../data/defaultConfig';
import { DEMO_CUSTOMER_ACCOUNTS } from '../data/demoCustomers';
import type { CustomerProfile } from '../types';

interface LandingLoginPageProps {
  customers: CustomerProfile[];
  onCustomerLogin: (accountNumber: string) => void;
  onStaffLogin: (staff: { name: string; email: string; username: string }) => void;
}

export function LandingLoginPage({
  customers,
  onCustomerLogin,
  onStaffLogin,
}: LandingLoginPageProps) {
  const [activeTab, setActiveTab] = useState<'customer' | 'staff'>('customer');

  // Customer Login state
  const [accountInput, setAccountInput] = useState('');
  const [customerError, setCustomerError] = useState('');

  // Bank Staff Login state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staffError, setStaffError] = useState('');

  const handleCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = accountInput.trim();
    if (!trimmed) {
      setCustomerError('Please enter a Demo Account Number to continue.');
      return;
    }
    if (!/^\d{8}$/.test(trimmed)) {
      setCustomerError(
        'Invalid format. Demo Account Numbers are 8 digits (for example: 10010001).'
      );
      return;
    }
    const found = customers.find((c) => c.accountNumber === trimmed);
    if (!found) {
      setCustomerError(
        `Account number ${trimmed} was not found. Use one of the five demo accounts: ${DEMO_CUSTOMER_ACCOUNTS.join(', ')}.`
      );
      return;
    }
    setCustomerError('');
    onCustomerLogin(found.accountNumber);
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const em = email.trim().toLowerCase();
    const pw = password;

    if (!u || !em || !pw) {
      setStaffError('Please enter username, email address, and password.');
      return;
    }

    const match = DEMO_STAFF_ACCOUNTS.find(
      (s) =>
        s.username.toLowerCase() === u &&
        s.email.toLowerCase() === em &&
        s.password === pw
    );

    if (!match) {
      setStaffError(
        'Invalid demo credentials. Check the README or use the quick-fill option below for evaluation.'
      );
      return;
    }

    setStaffError('');
    onStaffLogin({ name: match.name, email: match.email, username: match.username });
  };

  const fillDemoStaff = () => {
    const primary = DEMO_STAFF_ACCOUNTS[0];
    setUsername(primary.username);
    setEmail(primary.email);
    setPassword(primary.password);
    setStaffError('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      {/* Minimal Header */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-4 flex items-center justify-between gap-4">
        <LoanWiseLogo />
        <div className="hidden sm:flex items-center gap-6 text-xs font-medium text-slate-600">
          <span>Client-Side ML Engine</span>
          <span aria-hidden="true">·</span>
          <span>Logistic Regression · Decision Tree · Random Forest</span>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 py-10">
        <div className="w-full max-w-[1140px] grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_6px_28px_rgba(20,43,74,0.06)] items-stretch">
          {/* Left Navy Hero Panel */}
          <div className="lg:col-span-6 bg-[#142B4A] text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div>
              <div className="text-xs font-semibold text-blue-200 tracking-wide">
                Explainable Credit Analytics
              </div>
              <h1 className="mt-3 text-3xl sm:text-[34px] font-bold tracking-tight leading-tight text-white [text-wrap:balance]">
                Smarter Credit Decisions Through Explainable Machine Learning.
              </h1>
              <p className="mt-4 text-sm sm:text-[15px] text-slate-200 leading-relaxed max-w-[46ch]">
                LoanWise AI helps applicants estimate loan eligibility transparently and enables Indian bank credit analysts to review default risk with auditable Logistic Regression, Decision Tree, and Random Forest models.
              </p>
            </div>

            <div className="flex justify-center lg:justify-start">
              <BankingHeroIllustration />
            </div>

            <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-mono font-semibold text-white text-base">3 Models</div>
                <div className="text-slate-300 mt-0.5">Trained in-browser</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-white text-base">100% Local</div>
                <div className="text-slate-300 mt-0.5">Zero LLM or cloud API</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-white text-base">INR Ready</div>
                <div className="text-slate-300 mt-0.5">Indian banking demo</div>
              </div>
            </div>
          </div>

          {/* Right Authentication Panel */}
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
            <div className="max-w-[420px] w-full mx-auto">
              <h2 className="text-2xl font-bold tracking-tight text-[#142B4A]">
                Sign in to LoanWise AI
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Select your portal below. Never enter real bank credentials.
              </p>

              {/* Portal Switch Tabs */}
              <div
                className="mt-6 grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200"
                role="tablist"
                aria-label="Login portal selector"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'customer'}
                  onClick={() => {
                    setActiveTab('customer');
                    setCustomerError('');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 text-[13px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'customer'
                      ? 'bg-white text-[#142B4A] shadow-sm'
                      : 'text-slate-600 hover:text-[#142B4A]'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>Customer Login</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'staff'}
                  onClick={() => {
                    setActiveTab('staff');
                    setStaffError('');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 text-[13px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'staff'
                      ? 'bg-white text-[#142B4A] shadow-sm'
                      : 'text-slate-600 hover:text-[#142B4A]'
                  }`}
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Bank Staff Login</span>
                </button>
              </div>

              {activeTab === 'customer' ? (
                <form onSubmit={handleCustomerSubmit} className="mt-6 space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="demo-account-number"
                      className="block text-sm font-semibold text-[#0F1F33] mb-1.5"
                    >
                      Demo Account Number
                    </label>
                    <input
                      id="demo-account-number"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={accountInput}
                      onChange={(e) => {
                        setAccountInput(e.target.value.replace(/\D/g, ''));
                        if (customerError) setCustomerError('');
                      }}
                      placeholder="e.g. 10010001"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm font-mono tracking-wider text-[#0F1F33] focus:outline-none focus:ring-2 focus:ring-[#3267A8] focus:border-[#3267A8]"
                    />
                  </div>

                  {customerError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{customerError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#142B4A] hover:bg-[#1C3A63] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <span>Open Customer Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* Demo account quick selector */}
                  <div className="pt-4 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-600 mb-2.5">
                      Fictional Demo Accounts (Click to select)
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {DEMO_CUSTOMER_ACCOUNTS.map((acct) => {
                        const profile = customers.find((c) => c.accountNumber === acct);
                        if (!profile) return null;
                        const selected = accountInput === acct;
                        return (
                          <button
                            key={acct}
                            type="button"
                            onClick={() => {
                              setAccountInput(acct);
                              setCustomerError('');
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-md border text-left text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#3267A8] bg-[#3267A8]/5 text-[#142B4A]'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="font-mono font-semibold tabular-nums">{acct}</span>
                            <span className="truncate ml-3 text-slate-600">
                              {profile.name} · Score {profile.creditScore}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleStaffSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="staff-username"
                      className="block text-sm font-semibold text-[#0F1F33] mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="staff-username"
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (staffError) setStaffError('');
                      }}
                      placeholder="admin.credit"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm text-[#0F1F33] focus:outline-none focus:ring-2 focus:ring-[#3267A8] focus:border-[#3267A8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-email"
                      className="block text-sm font-semibold text-[#0F1F33] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="staff-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (staffError) setStaffError('');
                      }}
                      placeholder="staff@loanwise-demo.in"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm text-[#0F1F33] focus:outline-none focus:ring-2 focus:ring-[#3267A8] focus:border-[#3267A8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-password"
                      className="block text-sm font-semibold text-[#0F1F33] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="staff-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (staffError) setStaffError('');
                        }}
                        placeholder="Enter demo password"
                        className="w-full px-3.5 py-2.5 pr-10 border border-slate-300 rounded-md text-sm text-[#0F1F33] focus:outline-none focus:ring-2 focus:ring-[#3267A8] focus:border-[#3267A8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {staffError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{staffError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#142B4A] hover:bg-[#1C3A63] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Open Bank Staff Dashboard</span>
                  </button>

                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 leading-relaxed">
                      Simulated demo authentication only. Credentials are also listed in the README.
                    </div>
                    <button
                      type="button"
                      onClick={fillDemoStaff}
                      className="px-3 py-1.5 text-xs font-semibold text-[#3267A8] border border-[#3267A8]/30 hover:bg-[#3267A8]/5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Fill Demo Login
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#3267A8] shrink-0 mt-0.5" />
                <span>
                  Educational decision-support system running entirely in your browser. All accounts, credit scores, and assessments are synthetic.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        LoanWise AI — Explainable Loan Default Prediction & Credit Eligibility System · Educational Demo Only
      </footer>
    </div>
  );
}
