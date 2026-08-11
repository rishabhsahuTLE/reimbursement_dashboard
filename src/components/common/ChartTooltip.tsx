interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  labelFormatter?: (label: string | number) => string;
  valueFormatter?: (value: number) => string;
}

export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="chart-tooltip">
      {label != null && (
        <div className="chart-tooltip-label">{labelFormatter ? labelFormatter(label) : label}</div>
      )}
      {payload.map((item, i) => (
        <div className="chart-tooltip-row" key={`${item.dataKey ?? item.name ?? i}`}>
          <span className="chart-tooltip-key">
            <span className="chart-tooltip-swatch" style={{ background: item.color }} />
            {item.name}
          </span>
          <span className="chart-tooltip-value">
            {typeof item.value === 'number'
              ? valueFormatter
                ? valueFormatter(item.value)
                : item.value.toLocaleString('en-IN')
              : item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
