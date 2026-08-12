import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../layout/Card';
import { ToggleGroup } from '../common/ToggleGroup';
import { formatINRCompact } from '../../utils/format';
import departmentSpend from '../../data/departmentSpend.json';

type View = 'department' | 'bu';
type DisplayMode = 'grouped' | 'overlay';

const BU_TOP_N = 15;

// Which dataKeys hold the Zing and Quest2travel slices of the "actual" stack in
// each view — whichever one is the sheet's own real total for that category vs.
// the other sheet's total allocated pro-rata onto it (see caption + departmentSpend.ts).
// Color is assigned by entity (Zing / Quest2travel), not by stack position, so the
// same series reads the same color in both views.
interface StackConfig {
  zingKey: 'approvedTotal' | 'zingAllocated';
  zingName: string;
  travelKey: 'travelAllocated' | 'totalAmount';
  travelName: string;
}

const DEPARTMENT_CONFIG: StackConfig = {
  zingKey: 'approvedTotal',
  zingName: 'Zing (reimbursements)',
  travelKey: 'travelAllocated',
  travelName: 'Quest2travel (allocated)',
};

const BU_CONFIG: StackConfig = {
  zingKey: 'zingAllocated',
  zingName: 'Zing (allocated)',
  travelKey: 'totalAmount',
  travelName: 'Quest2travel (bookings)',
};

const BUDGET_COLOR = 'var(--series-1)';
const ZING_COLOR = 'var(--series-2)';
const TRAVEL_COLOR = 'var(--series-3)';
const CHART_MARGIN = { top: 4, right: 8, bottom: 0, left: 0 };

// Reads straight off the hovered category's full data row (not just the dataKeys
// present in whichever chart the Tooltip is attached to) — works the same whether
// the Tooltip lives on the grouped-bars chart or on either half of the overlay pair.
function BudgetTooltip({
  active,
  payload,
  label,
  config,
}: {
  active?: boolean;
  payload?: { payload: Record<string, string | number> }[];
  label?: string;
  config: StackConfig;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const budget = Number(row.budget) || 0;
  const zing = Number(row[config.zingKey]) || 0;
  const travel = Number(row[config.travelKey]) || 0;
  const actual = zing + travel;
  const variance = budget - actual;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: BUDGET_COLOR }} />
          Budget (illustrative)
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(budget)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: ZING_COLOR }} />
          {config.zingName}
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(zing)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: TRAVEL_COLOR }} />
          {config.travelName}
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(travel)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">Actual total</span>
        <span className="chart-tooltip-value">{formatINRCompact(actual)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">{variance >= 0 ? 'Under budget' : 'Over budget'}</span>
        <span className="chart-tooltip-value">{formatINRCompact(Math.abs(variance))}</span>
      </div>
    </div>
  );
}

// Hand-rolled legend for overlay mode: the dashed budget "container" bar and the
// two stacked actual segments live in two separate BarCharts, so Recharts' own
// <Legend> (scoped to a single chart's Bars) can't list all three together.
function OverlayLegend({ config }: { config: StackConfig }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 16,
        marginBottom: 6,
        fontSize: 12,
        color: 'var(--text-secondary)',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <span
          style={{
            width: 14,
            height: 10,
            border: `1.5px dashed ${BUDGET_COLOR}`,
            borderRadius: 2,
            display: 'inline-block',
          }}
        />
        Budget (illustrative)
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <span style={{ width: 10, height: 10, borderRadius: 2, background: ZING_COLOR, display: 'inline-block' }} />
        {config.zingName}
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <span style={{ width: 10, height: 10, borderRadius: 2, background: TRAVEL_COLOR, display: 'inline-block' }} />
        {config.travelName}
      </span>
    </div>
  );
}

export function DepartmentSpendChart() {
  const [view, setView] = useState<View>('department');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('grouped');

  const buRows = useMemo(() => {
    const sorted = [...departmentSpend.byBU].sort((a, b) => b.actualTotal - a.actualTotal);
    const top = sorted.slice(0, BU_TOP_N);
    const rest = sorted.slice(BU_TOP_N);
    if (rest.length === 0) return { rows: top, hiddenCount: 0 };
    const otherTotals = rest.reduce(
      (acc, r) => ({
        totalAmount: acc.totalAmount + r.totalAmount,
        bookingCount: acc.bookingCount + r.bookingCount,
        zingAllocated: acc.zingAllocated + r.zingAllocated,
        actualTotal: acc.actualTotal + r.actualTotal,
        budget: acc.budget + r.budget,
      }),
      { totalAmount: 0, bookingCount: 0, zingAllocated: 0, actualTotal: 0, budget: 0 },
    );
    const other = {
      bu: `Other (${rest.length})`,
      ...otherTotals,
      avgAmount: otherTotals.bookingCount ? otherTotals.totalAmount / otherTotals.bookingCount : 0,
    };
    return { rows: [...top, other], hiddenCount: rest.length };
  }, []);

  const config = view === 'department' ? DEPARTMENT_CONFIG : BU_CONFIG;
  const data: Record<string, string | number>[] = view === 'department' ? departmentSpend.byDepartment : buRows.rows;
  const categoryKey = view === 'department' ? 'department' : 'bu';

  // Overlay mode draws budget and actual as two independently-scaled BarCharts
  // stacked via CSS, so they must share one explicit Y domain — otherwise each
  // chart auto-scales to its own max and bar heights stop being comparable.
  const overlayDomain: [number, number] = useMemo(() => {
    const max = data.reduce((m, r) => Math.max(m, Number(r.budget) || 0, Number(r.actualTotal) || 0), 0);
    return [0, Math.ceil(max * 1.08)];
  }, [data]);

  return (
    <Card
      title="Department spend: budget vs. actual"
      subtitle={
        view === 'department'
          ? 'Zing reimbursements + allocated travel spend, by department'
          : 'Quest2travel bookings + allocated reimbursements, by BU'
      }
      span={8}
      toolbar={
        <>
          <ToggleGroup
            ariaLabel="Group by"
            value={view}
            onChange={setView}
            options={[
              { value: 'department', label: 'Department' },
              { value: 'bu', label: 'BU' },
            ]}
          />
          <ToggleGroup
            ariaLabel="Chart style"
            value={displayMode}
            onChange={setDisplayMode}
            options={[
              { value: 'grouped', label: 'Grouped' },
              { value: 'overlay', label: 'Overlay' },
            ]}
          />
        </>
      }
    >
      {displayMode === 'grouped' ? (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={CHART_MARGIN} barCategoryGap="24%">
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey={categoryKey}
              tickLine={false}
              axisLine={{ stroke: 'var(--axis-line)' }}
              interval={0}
              angle={-35}
              textAnchor="end"
              height={78}
              tick={{ fontSize: 10.5 }}
            />
            <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => formatINRCompact(v)} />
            <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<BudgetTooltip config={config} />} />
            <Legend
              verticalAlign="top"
              align="right"
              height={28}
              iconType="rect"
              wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
            />
            <Bar
              dataKey="budget"
              name="Budget (illustrative)"
              fill={BUDGET_COLOR}
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              isAnimationActive={false}
            />
            <Bar
              dataKey={config.zingKey}
              name={config.zingName}
              stackId="actual"
              fill={ZING_COLOR}
              stroke="var(--surface)"
              strokeWidth={2}
              radius={[0, 0, 4, 4]}
              maxBarSize={16}
              isAnimationActive={false}
            />
            <Bar
              dataKey={config.travelKey}
              name={config.travelName}
              stackId="actual"
              fill={TRAVEL_COLOR}
              stroke="var(--surface)"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <>
          <OverlayLegend config={config} />
          <div style={{ position: 'relative', height: 300 }}>
            {/* Background layer: one dashed, unfilled "container" bar per category sized to budget. */}
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data} margin={CHART_MARGIN} barCategoryGap="24%">
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey={categoryKey}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--axis-line)' }}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={78}
                  tick={{ fontSize: 10.5 }}
                />
                <YAxis
                  domain={overlayDomain}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v) => formatINRCompact(v)}
                />
                <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<BudgetTooltip config={config} />} />
                <Bar
                  dataKey="budget"
                  name="Budget (illustrative)"
                  fill={BUDGET_COLOR}
                  fillOpacity={0.06}
                  stroke={BUDGET_COLOR}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={34}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
            {/* Foreground layer: the narrower solid stacked Zing+Quest2travel bar, nested inside the budget bar above. */}
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data} margin={CHART_MARGIN} barCategoryGap="24%">
                  <XAxis dataKey={categoryKey} tickLine={false} axisLine={false} tick={false} interval={0} height={78} />
                  <YAxis domain={overlayDomain} tickLine={false} axisLine={false} width={48} tick={false} />
                  <Bar
                    dataKey={config.zingKey}
                    name={config.zingName}
                    stackId="actual"
                    fill={ZING_COLOR}
                    radius={[0, 0, 3, 3]}
                    maxBarSize={16}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey={config.travelKey}
                    name={config.travelName}
                    stackId="actual"
                    fill={TRAVEL_COLOR}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={16}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
      <p className="caption">
        {view === 'department'
          ? `${departmentSpend.byDepartment.length} departments`
          : `Top ${BU_TOP_N} of ${departmentSpend.byBU.length} BUs by total spend${
              buRows.hiddenCount > 0 ? ` — remaining ${buRows.hiddenCount} folded into "Other"` : ''
            }`}
        {' · budget is mocked for illustration (no real budget data exists) and the '}
        {view === 'department' ? 'Quest2travel' : 'Zing'} slice is allocated pro-rata from its sheet total — Zing
        and Quest2travel don&apos;t share a common department/BU key.
        {displayMode === 'overlay' ? ' Dashed outline = budget; solid bar nested inside = actual.' : ''}
      </p>
    </Card>
  );
}
