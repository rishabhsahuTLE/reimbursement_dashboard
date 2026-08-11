import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface BarDatum {
  label: string;
  value: number;
  [extra: string]: unknown;
}

interface SingleMetricBarChartProps {
  data: BarDatum[];
  valueFormatter: (value: number) => string;
  color?: string;
  height?: number;
  renderTooltipExtra?: (row: BarDatum) => { label: string; value: string }[];
}

function CustomTooltip({
  active,
  payload,
  valueFormatter,
  color,
  renderTooltipExtra,
}: {
  active?: boolean;
  payload?: { payload: BarDatum }[];
  valueFormatter: (value: number) => string;
  color: string;
  renderTooltipExtra?: (row: BarDatum) => { label: string; value: string }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const extra = renderTooltipExtra?.(row) ?? [];

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{row.label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: color }} />
          Value
        </span>
        <span className="chart-tooltip-value">{valueFormatter(row.value)}</span>
      </div>
      {extra.map((e) => (
        <div className="chart-tooltip-row" key={e.label}>
          <span className="chart-tooltip-key">{e.label}</span>
          <span className="chart-tooltip-value">{e.value}</span>
        </div>
      ))}
    </div>
  );
}

export function SingleMetricBarChart({
  data,
  valueFormatter,
  color = 'var(--series-1)',
  height = 240,
  renderTooltipExtra,
}: SingleMetricBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} strokeDasharray="0" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={{ stroke: 'var(--axis-line)' }}
          interval={0}
          angle={-28}
          textAnchor="end"
          height={54}
        />
        <YAxis tickLine={false} axisLine={false} width={46} tickFormatter={valueFormatter} />
        <Tooltip
          cursor={{ fill: 'var(--surface-2)' }}
          content={
            <CustomTooltip valueFormatter={valueFormatter} color={color} renderTooltipExtra={renderTooltipExtra} />
          }
        />
        <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
