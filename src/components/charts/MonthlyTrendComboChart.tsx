import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../layout/Card';
import { formatINRCompact, formatPct } from '../../utils/format';
import monthlyTrend from '../../data/monthlyTrend.json';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} '${year.slice(2)}`;
}

const data = monthlyTrend.months.map((m, i) => ({
  period: periodLabel(m),
  totalAmount: monthlyTrend.totalAmount[i],
  pctChange: monthlyTrend.pctChangeVsPrevMonth[i],
}));

function PctDeltaLabel({
  x,
  y,
  width,
  value,
}: {
  x?: number;
  y?: number;
  width?: number;
  value?: number | null;
}) {
  if (value == null || x == null || y == null || width == null) return null;
  const isUp = value >= 0;
  return (
    <text
      x={x + width / 2}
      y={y - 8}
      textAnchor="middle"
      fontSize={11}
      fontFamily="var(--font-mono)"
      fill={isUp ? 'var(--good)' : 'var(--critical)'}
    >
      {isUp ? '▲' : '▼'} {Math.abs(value).toFixed(1)}%
    </text>
  );
}

function AmountTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { payload: { totalAmount: number; pctChange: number | null } }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const { totalAmount, pctChange } = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: 'var(--series-1)' }} />
          Total approved
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(totalAmount)}</span>
      </div>
      {pctChange != null && (
        <div className="chart-tooltip-row">
          <span className="chart-tooltip-key">vs. previous month</span>
          <span className={`chart-tooltip-value ${pctChange >= 0 ? 'delta-up' : 'delta-down'}`}>
            {formatPct(pctChange)}
          </span>
        </div>
      )}
    </div>
  );
}

export function MonthlyTrendComboChart() {
  return (
    <Card title="Monthly trend analysis" subtitle="Total spend and momentum, month over month" span={6}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 24, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={{ stroke: 'var(--axis-line)' }}
            tick={{ fontSize: 10.5 }}
          />
          <YAxis tickLine={false} axisLine={false} width={54} tickFormatter={(v) => formatINRCompact(v)} />
          <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<AmountTooltip />} />
          <Bar dataKey="totalAmount" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            <LabelList dataKey="pctChange" content={<PctDeltaLabel />} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="caption">
        Total approved spend per month. ▲/▼ labels show % change vs. the previous month (first month has no prior
        period to compare).
      </p>
    </Card>
  );
}
