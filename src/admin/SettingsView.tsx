import { Info, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_PRICING_CONFIG } from '../data/defaultConfig';
import type { PricingConfig } from '../types';

interface SettingsViewProps {
  pricing: PricingConfig;
  onUpdatePricing: (next: PricingConfig) => void;
  onResetAllData: () => void;
}

export function SettingsView({
  pricing,
  onUpdatePricing,
  onResetAllData,
}: SettingsViewProps) {
  const setNum = (field: keyof PricingConfig, value: number) => {
    onUpdatePricing({ ...pricing, [field]: value });
  };

  return (
    <div className="space-y-6 max-w-[920px]">
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3 flex items-start gap-3 text-xs text-[#92400E]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Pricing Demonstration Disclaimer:</strong> Interest-rate assumptions and income multipliers configured below are illustrative project parameters. They do <strong>not</strong> represent actual Indian bank offers, RBI repo rates, or guaranteed future rates.
        </span>
      </div>

      {/* Pricing & Tenure Configuration */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-[16px] font-bold text-[#142B4A]">
              Loan Interest & Eligibility Assumptions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes immediately update both Customer and Staff eligibility calculations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdatePricing(DEFAULT_PRICING_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Default Pricing</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Base Reference Rate (% p.a.)</label>
            <input
              type="number"
              step={0.25}
              min={5}
              max={15}
              value={pricing.baseRate}
              onChange={(e) => setNum('baseRate', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Max DTI for Eligibility (%)</label>
            <input
              type="number"
              step={1}
              min={25}
              max={70}
              value={pricing.maxDtiForEligibility}
              onChange={(e) => setNum('maxDtiForEligibility', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Max Suggested Tenure (Yrs)</label>
            <input
              type="number"
              min={3}
              max={30}
              value={pricing.maxTenureYears}
              onChange={(e) => setNum('maxTenureYears', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Low Risk Spread Min (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.lowRiskSpreadMin}
              onChange={(e) => setNum('lowRiskSpreadMin', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Low Risk Spread Max (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.lowRiskSpreadMax}
              onChange={(e) => setNum('lowRiskSpreadMax', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Low Risk Income Multiplier (×)</label>
            <input
              type="number"
              step={0.5}
              min={1}
              max={8}
              value={pricing.incomeMultiplierLow}
              onChange={(e) => setNum('incomeMultiplierLow', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Medium Risk Spread Min (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.mediumRiskSpreadMin}
              onChange={(e) => setNum('mediumRiskSpreadMin', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Medium Risk Spread Max (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.mediumRiskSpreadMax}
              onChange={(e) => setNum('mediumRiskSpreadMax', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Med Risk Income Multiplier (×)</label>
            <input
              type="number"
              step={0.5}
              min={1}
              max={6}
              value={pricing.incomeMultiplierMed}
              onChange={(e) => setNum('incomeMultiplierMed', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">High Risk Spread Min (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.highRiskSpreadMin}
              onChange={(e) => setNum('highRiskSpreadMin', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">High Risk Spread Max (+%)</label>
            <input
              type="number"
              step={0.25}
              value={pricing.highRiskSpreadMax}
              onChange={(e) => setNum('highRiskSpreadMax', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">High Risk Income Multiplier (×)</label>
            <input
              type="number"
              step={0.5}
              min={0.5}
              max={4}
              value={pricing.incomeMultiplierHigh}
              onChange={(e) => setNum('incomeMultiplierHigh', Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </div>
        </div>
      </section>

      {/* LocalStorage Reset */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-bold text-[#142B4A]">Reset Demo Data</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Clears saved customer edits, assessments, pricing overrides, and segment rules from browser LocalStorage and restores initial demo fixtures.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllData}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] hover:bg-red-100 rounded-md cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset All Demo Data</span>
        </button>
      </section>
    </div>
  );
}
