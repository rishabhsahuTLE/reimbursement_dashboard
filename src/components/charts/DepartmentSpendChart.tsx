import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../layout/Card';
import { ToggleGroup } from '../common/ToggleGroup';
import { formatINRCompact } from '../../utils/format';
import departmentSpend from '../../data/departmentSpend.json';

type View = 'department' | 'bu';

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

function BudgetTooltip({
  active,
  payload,
  label,
  config,
}: {
  active?: boolean;
  payload?: { value: number; dataKey: string }[];
  label?: string;
  config: StackConfig;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const budget = payload.find((p) => p.dataKey === 'budget')?.value ?? 0;
  const zing = payload.find((p) => p.dataKey === config.zingKey)?.value ?? 0;
  const travel = payload.find((p) => p.dataKey === config.travelKey)?.value ?? 0;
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

export function DepartmentSpendChart() {
  const [view, setView] = useState<View>('department');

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
        <ToggleGroup
          ariaLabel="Group by"
          value={view}
          onChange={setView}
          options={[
            { value: 'department', label: 'Department' },
            { value: 'bu', label: 'BU' },
          ]}
        />
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barCategoryGap="24%">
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
      <p className="caption">
        {view === 'department'
          ? `${departmentSpend.byDepartment.length} departments`
          : `Top ${BU_TOP_N} of ${departmentSpend.byBU.length} BUs by total spend${
              buRows.hiddenCount > 0 ? ` — remaining ${buRows.hiddenCount} folded into "Other"` : ''
            }`}
        {' · budget is mocked for illustration (no real budget data exists) and the '}
        {view === 'department' ? 'Quest2travel' : 'Zing'} slice is allocated pro-rata from its sheet total — Zing
        and Quest2travel don&apos;t share a common department/BU key.
      </p>
    </Card>
  );
}
