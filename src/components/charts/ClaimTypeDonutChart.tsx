import { useEffect, useMemo, useRef, useState } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card } from '../layout/Card';
import { Dropdown } from '../common/Dropdown';
import { formatINRCompact } from '../../utils/format';
import claimTypeDistribution from '../../data/claimTypeDistribution.json';

type TopN = '5' | '10';

// Only 7 individual slices are ever shown at once — the categorical palette has 8
// colors and one is permanently reserved for Quest2travel (kept consistent with its
// color elsewhere in the app), so more than 7 individual Zing categories would need
// a synthetic 9th hue. The rest always folds into a neutral "Other" wedge instead.
const MAX_INDIVIDUAL_SLICES = 7;
const OTHER_COLOR = 'var(--text-muted)';
const QUEST2TRAVEL_KEY = 'quest2travel';
const QUEST2TRAVEL_COLOR = 'var(--series-3)';
const ZING_COLOR_POOL = [
  'var(--series-1)',
  'var(--series-2)',
  'var(--series-4)',
  'var(--series-5)',
  'var(--series-6)',
  'var(--series-7)',
  'var(--series-8)',
];

// Already sorted desc by totalAmount by the data-prep transform.
const allCategories = claimTypeDistribution.categories;
const grandTotal = allCategories.reduce((s, c) => s + c.totalAmount, 0);

// Fixed color per category, independent of the Top 5 / Top 10 selection below — a
// category never changes color just because the dropdown changed which slices fold
// into "Other" (color follows the entity, never its rank).
const colorByKey = new Map<string, string>();
{
  let zingSlot = 0;
  for (const c of allCategories) {
    if (c.key === QUEST2TRAVEL_KEY) {
      colorByKey.set(c.key, QUEST2TRAVEL_COLOR);
    } else if (zingSlot < ZING_COLOR_POOL.length) {
      colorByKey.set(c.key, ZING_COLOR_POOL[zingSlot]);
      zingSlot += 1;
    }
  }
}

interface Slice {
  key: string;
  label: string;
  totalAmount: number;
  count: number;
  fill: string;
}

function DonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Slice }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const share = grandTotal ? (row.totalAmount / grandTotal) * 100 : 0;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{row.label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: row.fill }} />
          Total
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(row.totalAmount)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">Share</span>
        <span className="chart-tooltip-value">{share.toFixed(1)}%</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">Claims / bookings</span>
        <span className="chart-tooltip-value">{row.count}</span>
      </div>
    </div>
  );
}

export function ClaimTypeDonutChart() {
  const [topN, setTopN] = useState<TopN>('10');
  const [hovered, setHovered] = useState<Slice | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // Pie's cx="38%" resolves against the plot area *after* Recharts subtracts the
  // legend's measured width (it sits to the right), so the true pixel center isn't
  // 38% of this div's own width — it has to be measured from the rendered legend.
  const [centerLeft, setCenterLeft] = useState<number | null>(null);

  const rows: Slice[] = useMemo(() => {
    const effectiveN = Math.min(Number(topN), MAX_INDIVIDUAL_SLICES, allCategories.length);
    const top = allCategories.slice(0, effectiveN);
    const rest = allCategories.slice(effectiveN);
    const slices: Slice[] = top.map((c) => ({
      key: c.key,
      label: c.label,
      totalAmount: c.totalAmount,
      count: c.count,
      fill: colorByKey.get(c.key) ?? OTHER_COLOR,
    }));
    if (rest.length > 0) {
      slices.push({
        key: 'other',
        label: `Other (${rest.length})`,
        totalAmount: rest.reduce((s, c) => s + c.totalAmount, 0),
        count: rest.reduce((s, c) => s + c.count, 0),
        fill: OTHER_COLOR,
      });
    }
    return slices;
  }, [topN]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const recomputeCenter = () => {
      const containerWidth = container.getBoundingClientRect().width;
      const legendEl = container.querySelector<HTMLElement>('.recharts-legend-wrapper');
      const legendWidth = legendEl ? legendEl.getBoundingClientRect().width : 0;
      setCenterLeft((containerWidth - legendWidth) * 0.38);
    };

    recomputeCenter();
    const observer = new ResizeObserver(recomputeCenter);
    observer.observe(container);
    const legendEl = container.querySelector('.recharts-legend-wrapper');
    if (legendEl) observer.observe(legendEl);
    return () => observer.disconnect();
  }, [rows]);

  return (
    <Card
      title="By Claim Type"
      subtitle="Zing claim types + Quest2travel, treated as one more expense head"
      span={5}
      toolbar={
        <Dropdown
          ariaLabel="Show top"
          value={topN}
          onChange={setTopN}
          options={[
            { value: '5', label: 'Top 5' },
            { value: '10', label: 'Top 10' },
          ]}
        />
      }
    >
      <div ref={containerRef} style={{ position: 'relative', height: 280 }}>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={rows}
              dataKey="totalAmount"
              nameKey="label"
              cx="38%"
              cy="50%"
              innerRadius="55%"
              outerRadius="85%"
              paddingAngle={2}
              isAnimationActive={false}
              onMouseEnter={(_, index) => setHovered(rows[index])}
              onMouseLeave={() => setHovered(null)}
            >
              {rows.map((r) => (
                <Cell key={r.key} fill={r.fill} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
            <Legend
              layout="vertical"
              align="right"
              verticalAlign="middle"
              iconType="square"
              wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: centerLeft ?? '38%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div className="stat-value" style={{ fontSize: 15 }}>
            {formatINRCompact(hovered ? hovered.totalAmount : grandTotal)}
          </div>
          <div className="caption">{hovered ? hovered.label : 'Total'}</div>
        </div>
      </div>
      <p className="caption">
        {rows.length} categories shown · Quest2travel has no claim type of its own in the source data — its total
        travel spend is folded in here as one more expense head, alongside Zing&apos;s real claim types.
      </p>
    </Card>
  );
}
