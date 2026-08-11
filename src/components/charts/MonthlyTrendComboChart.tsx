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

function AmountTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: 'var(--series-1)' }} />
          Total approved
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(payload[0].value)}</span>
      </div>
    </div>
  );
}

function PctTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number | null }[]; label?: string }) {
  if (!active || !payload || payload.length === 0 || payload[0].value == null) return null;
  const value = payload[0].value;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">vs. previous month</span>
        <span className={`chart-tooltip-value ${value >= 0 ? 'delta-up' : 'delta-down'}`}>{formatPct(value)}</span>
      </div>
    </div>
  );
}

export function MonthlyTrendComboChart() {
  return (
    <Card title="Monthly trend analysis" subtitle="Total spend and momentum, month over month" span={6}>
      <ResponsiveContainer width="100%" height={190}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="period" tickLine={false} axisLine={false} tick={false} height={4} />
          <YAxis tickLine={false} axisLine={false} width={54} tickFormatter={(v) => formatINRCompact(v)} />
          <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<AmountTooltip />} />
          <Bar
            dataKey="totalAmount"
            fill="var(--series-1)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>

      <ResponsiveContainer width="100%" height={110}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={{ stroke: 'var(--axis-line)' }}
            tick={{ fontSize: 10.5 }}
          />
          <YAxis tickLine={false} axisLine={false} width={54} tickFormatter={(v) => `${v}%`} />
          <ReferenceLine y={0} stroke="var(--axis-line)" />
          <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<PctTooltip />} />
          <Bar dataKey="pctChange" radius={[3, 3, 3, 3]} maxBarSize={22} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.pctChange == null ? 'transparent' : d.pctChange >= 0 ? 'var(--series-1)' : 'var(--series-8)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="caption">
        Top: total approved spend per month. Bottom: % change vs. the previous month (first month has no prior period
        to compare).
      </p>
    </Card>
  );
}
