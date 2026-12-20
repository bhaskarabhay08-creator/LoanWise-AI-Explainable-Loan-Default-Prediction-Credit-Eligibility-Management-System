import React, { useState } from 'react';
import { LogOut, Menu, User, X } from 'lucide-react';
import { LoanWiseLogo, SidebarBankIllustration } from './BrandMarks';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarShellProps {
  portalLabel: string;
  navItems: NavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  headerTitle: string;
  headerSubtitle: string;
  userName: string;
  userMeta: string;
  headerAction?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}

export function SidebarShell({
  portalLabel,
  navItems,
  activeNav,
  onSelectNav,
  headerTitle,
  headerSubtitle,
  userName,
  userMeta,
  headerAction,
  onLogout,
  children,
}: SidebarShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#142B4A] text-white">
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <LoanWiseLogo light />
        <div className="mt-3 text-[11px] font-medium text-slate-300 tracking-wide">
          {portalLabel}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Portal navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13.5px] font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#3267A8] text-white shadow-sm'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 pt-2 pb-4 border-t border-white/10">
        <SidebarBankIllustration />
        <p className="text-[11px] text-center text-slate-300 leading-relaxed mt-2">
          Smarter Credit Decisions.
          <br />
          Explainable ML Demo.
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#0F1F33]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen no-print">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#0C1B30]/55"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-[264px] max-w-[82vw] h-full shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 z-10 p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarBody}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 no-print">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 rounded-md text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#142B4A] truncate">
                  {headerTitle}
                </h1>
                <p className="text-xs sm:text-[13px] text-slate-500 truncate mt-0.5">
                  {headerSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {headerAction}
              <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-[#142B4A]/10 text-[#142B4A] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-right leading-tight">
                  <div className="text-[13px] font-semibold text-[#0F1F33] whitespace-nowrap">
                    {userName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono whitespace-nowrap">
                    {userMeta}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>

        <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2 no-print">
          <span>
            Note: This is a decision-support demonstration for educational and internship purposes only. Not a real banking system or loan sanctioning engine.
          </span>
          <span className="whitespace-nowrap text-slate-600 font-medium">
            LoanWise AI · Explainable ML
          </span>
        </footer>
      </div>
    </div>
  );
}
