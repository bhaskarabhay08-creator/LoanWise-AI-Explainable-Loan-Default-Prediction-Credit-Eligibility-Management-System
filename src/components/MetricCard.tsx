import React from 'react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';

interface MetricCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg?: string;
  iconColor?: string;
  sparkData?: number[];
  sparkColor?: string;
}

export function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconBg = 'bg-[#3267A8]/10',
  iconColor = 'text-[#3267A8]',
  sparkData,
  sparkColor = '#3267A8',
}: MetricCardProps) {
  const chartData = sparkData?.map((v, i) => ({ i, v }));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,31,51,0.03)]">
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          className={`w-11 h-11 rounded-lg ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500 truncate">{label}</div>
          <div className="mt-1 text-[20px] sm:text-[22px] font-bold tracking-tight text-[#0F1F33] font-mono tabular-nums leading-tight truncate">
            {value}
          </div>
          {subtext && (
            <div className="mt-1 text-xs text-slate-500 truncate tabular-nums">{subtext}</div>
          )}
        </div>
      </div>

      {chartData && chartData.length > 1 && (
        <div className="hidden xl:block w-[68px] h-[38px] shrink-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={sparkColor}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
