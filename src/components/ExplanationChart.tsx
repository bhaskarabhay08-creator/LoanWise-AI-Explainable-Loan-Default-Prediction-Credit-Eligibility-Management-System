import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FeatureContribution } from '../types';

export function ContributionChart({
  contributions,
  height = 280,
}: {
  contributions: FeatureContribution[];
  height?: number;
}) {
  const data = contributions.slice(0, 8).map((c) => ({
    name: c.label.length > 20 ? c.label.replace('Requested ', '').replace(' Score', '') : c.label,
    contribution: Number(c.contribution.toFixed(3)),
    formattedValue: c.formattedValue,
    direction: c.direction,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: '#64748B', fontSize: 11 }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={142}
            tick={{ fill: '#0F1F33', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine x={0} stroke="#475569" strokeWidth={1.2} />
          <Tooltip
            formatter={(val: unknown, _name, item) => {
              const num = Number(val);
              const raw = item?.payload?.formattedValue ?? '';
              return [
                `${num >= 0 ? '+' : ''}${num.toFixed(3)} log-odds (Value: ${raw})`,
                num >= 0 ? 'Increases Risk' : 'Reduces Risk',
              ];
            }}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#CBD5E1',
              borderRadius: '6px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="contribution" radius={[3, 3, 3, 3]} barSize={18}>
            {data.map((entry, idx) => (
              <Cell
                key={`cell-${idx}`}
                fill={entry.contribution >= 0 ? '#B91C1C' : '#15803D'}
                fillOpacity={0.86}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
