import React from 'react';

export function LoanWiseLogo({ light = false }: { light?: boolean }) {
  const stroke = light ? '#FFFFFF' : '#142B4A';
  const accent = light ? '#93C5FD' : '#3267A8';

  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Pediment triangle */}
        <path
          d="M5 13L18 5L31 13H5Z"
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Columns */}
        <path
          d="M9 17V26M15 17V26M21 17V26M27 17V26"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Base */}
        <path
          d="M5 29H31"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Small center crest */}
        <circle cx="18" cy="10.2" r="1.4" fill={accent} />
      </svg>
      <div className="min-w-0 leading-tight">
        <div
          className={`text-[17px] font-bold tracking-tight whitespace-nowrap ${
            light ? 'text-white' : 'text-[#142B4A]'
          }`}
        >
          LoanWise AI
        </div>
        <div
          className={`text-[11px] font-medium tracking-wide whitespace-nowrap ${
            light ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          Credit Decision Support
        </div>
      </div>
    </div>
  );
}

/**
 * Subtle classical bank facade silhouette rendered at the bottom of the navy sidebar,
 * inspired by traditional Indian banking visual motifs.
 */
export function SidebarBankIllustration() {
  return (
    <svg
      viewBox="0 0 220 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto opacity-[0.14] pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M10 86H210" stroke="#93C5FD" strokeWidth="1.5" />
      <path d="M22 80H198" stroke="#93C5FD" strokeWidth="1.2" />
      <path d="M32 74H188" stroke="#93C5FD" strokeWidth="1.2" />
      {/* Pillars */}
      <rect x="44" y="42" width="10" height="32" stroke="#93C5FD" strokeWidth="1.1" />
      <rect x="72" y="42" width="10" height="32" stroke="#93C5FD" strokeWidth="1.1" />
      <rect x="105" y="42" width="10" height="32" stroke="#93C5FD" strokeWidth="1.1" />
      <rect x="138" y="42" width="10" height="32" stroke="#93C5FD" strokeWidth="1.1" />
      <rect x="166" y="42" width="10" height="32" stroke="#93C5FD" strokeWidth="1.1" />
      {/* Architrave & Roof */}
      <rect x="34" y="34" width="152" height="8" stroke="#93C5FD" strokeWidth="1.2" />
      <path d="M28 34L110 8L192 34H28Z" stroke="#93C5FD" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M56 30L110 14L164 30" stroke="#93C5FD" strokeWidth="1" opacity="0.7" />
      <circle cx="110" cy="24" r="3" stroke="#93C5FD" strokeWidth="1" />
      {/* Side decorative trees */}
      <path d="M18 80V66" stroke="#93C5FD" strokeWidth="1" />
      <circle cx="18" cy="60" r="6" stroke="#93C5FD" strokeWidth="1" />
      <path d="M202 80V66" stroke="#93C5FD" strokeWidth="1" />
      <circle cx="202" cy="60" r="6" stroke="#93C5FD" strokeWidth="1" />
    </svg>
  );
}

/**
 * Architectural Indian banking illustration used on the login screen
 */
export function BankingHeroIllustration() {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[380px] h-auto"
      aria-label="Explainable credit risk modeling illustration"
    >
      {/* Subtle architectural grid */}
      <rect x="16" y="18" width="388" height="224" rx="10" fill="#183459" stroke="#2B4E7C" strokeWidth="1" />
      <path d="M16 74H404M16 130H404M16 186H404" stroke="#254670" strokeWidth="0.7" />
      <path d="M94 18V242M172 18V242M250 18V242M328 18V242" stroke="#254670" strokeWidth="0.7" />

      {/* Classical banking silhouette */}
      <path d="M64 110L138 66L212 110H64Z" fill="#21426E" stroke="#60A5FA" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="74" y="110" width="128" height="10" fill="#1C3A63" stroke="#60A5FA" strokeWidth="1.1" />
      <rect x="86" y="120" width="12" height="58" fill="#1C3A63" stroke="#93C5FD" strokeWidth="1" />
      <rect x="114" y="120" width="12" height="58" fill="#1C3A63" stroke="#93C5FD" strokeWidth="1" />
      <rect x="150" y="120" width="12" height="58" fill="#1C3A63" stroke="#93C5FD" strokeWidth="1" />
      <rect x="178" y="120" width="12" height="58" fill="#1C3A63" stroke="#93C5FD" strokeWidth="1" />
      <rect x="68" y="178" width="140" height="8" rx="1" fill="#254B7D" stroke="#60A5FA" strokeWidth="1.1" />
      <rect x="58" y="186" width="160" height="8" rx="1" fill="#254B7D" stroke="#60A5FA" strokeWidth="1.1" />

      {/* Clean analytical bars */}
      <rect x="248" y="152" width="18" height="42" rx="2" fill="#3267A8" />
      <rect x="276" y="124" width="18" height="70" rx="2" fill="#4A86CC" />
      <rect x="304" y="96" width="18" height="98" rx="2" fill="#7FB3EA" />
      <rect x="332" y="112" width="18" height="82" rx="2" fill="#60A5FA" />
      <rect x="360" y="76" width="18" height="118" rx="2" fill="#BFDBFE" />

      {/* Decision trend line */}
      <path
        d="M242 138L272 114L302 104L332 88L374 58"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="242" cy="138" r="3.5" fill="#FFFFFF" />
      <circle cx="272" cy="114" r="3.5" fill="#FFFFFF" />
      <circle cx="302" cy="104" r="3.5" fill="#FFFFFF" />
      <circle cx="332" cy="88" r="3.5" fill="#FFFFFF" />
      <circle cx="374" cy="58" r="4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />

      {/* Subtle caption line */}
      <text x="58" y="218" fill="#CBD5E1" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
        Logistic Regression · Decision Tree · Random Forest
      </text>
    </svg>
  );
}
