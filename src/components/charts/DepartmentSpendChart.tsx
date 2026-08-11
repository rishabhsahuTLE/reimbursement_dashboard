import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../layout/Card';
import { ToggleGroup } from '../common/ToggleGroup';
import { SingleMetricBarChart } from '../common/SingleMetricBarChart';
import { formatINRCompact } from '../../utils/format';
import departmentSpend from '../../data/departmentSpend.json';

type View = 'department' | 'bu';

const BU_TOP_N = 15;

function DeptTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; dataKey: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const claimed = payload.find((p) => p.dataKey === 'claimedTotal')?.value ?? 0;
  const approved = payload.find((p) => p.dataKey === 'approvedTotal')?.value ?? 0;
  const variance = claimed - approved;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: 'var(--series-1)' }} />
          Claimed
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(claimed)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">
          <span className="chart-tooltip-swatch" style={{ background: 'var(--series-2)' }} />
          Approved
        </span>
        <span className="chart-tooltip-value">{formatINRCompact(approved)}</span>
      </div>
      <div className="chart-tooltip-row">
        <span className="chart-tooltip-key">Withheld/pending</span>
        <span className="chart-tooltip-value">{formatINRCompact(variance)}</span>
      </div>
    </div>
  );
}

export function DepartmentSpendChart() {
  const [view, setView] = useState<View>('department');

  const buData = useMemo(() => {
    const sorted = [...departmentSpend.byBU].sort((a, b) => b.totalAmount - a.totalAmount);
    const top = sorted.slice(0, BU_TOP_N);
    const rest = sorted.slice(BU_TOP_N);
    const otherTotal = rest.reduce((s, r) => s + r.totalAmount, 0);
    const otherBookings = rest.reduce((s, r) => s + r.bookingCount, 0);
    const rows = top.map((r) => ({
      label: r.bu,
      value: r.totalAmount,
      bookingCount: r.bookingCount,
      avgAmount: r.avgAmount,
    }));
    if (rest.length > 0) {
      rows.push({
        label: `Other (${rest.length})`,
        value: otherTotal,
        bookingCount: otherBookings,
        avgAmount: otherBookings ? otherTotal / otherBookings : 0,
      });
    }
    return { rows, hiddenCount: rest.length };
  }, []);

  return (
    <Card
      title="Department spend: claimed vs. approved"
      subtitle={view === 'department' ? 'Zing reimbursement claims' : 'Quest2travel bookings by BU'}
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
      {view === 'department' ? (
        <>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={departmentSpend.byDepartment}
              margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
              barCategoryGap="24%"
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="department"
                tickLine={false}
                axisLine={{ stroke: 'var(--axis-line)' }}
                interval={0}
                angle={-35}
                textAnchor="end"
                height={78}
                tick={{ fontSize: 10.5 }}
              />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => formatINRCompact(v)} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<DeptTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                height={28}
                iconType="rect"
                wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
              />
              <Bar
                dataKey="claimedTotal"
                name="Claimed"
                fill="var(--series-1)"
                radius={[4, 4, 0, 0]}
                maxBarSize={16}
                isAnimationActive={false}
              />
              <Bar
                dataKey="approvedTotal"
                name="Approved"
                fill="var(--series-2)"
                radius={[4, 4, 0, 0]}
                maxBarSize={16}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
          <p className="caption">
            {departmentSpend.byDepartment.length} departments · claimed = employee-submitted Bill Amount, approved =
            Action Amount actually paid out.
          </p>
        </>
      ) : (
        <>
          <SingleMetricBarChart
            data={buData.rows}
            valueFormatter={(v) => formatINRCompact(v)}
            color="var(--series-1)"
            height={300}
            renderTooltipExtra={(row) => [
              { label: 'Bookings', value: String(row.bookingCount) },
              { label: 'Avg fare', value: formatINRCompact(row.avgAmount as number) },
            ]}
          />
          <p className="caption">
            Top {BU_TOP_N} of {departmentSpend.byBU.length} BUs by total travel spend
            {buData.hiddenCount > 0 ? ` — remaining ${buData.hiddenCount} folded into "Other"` : ''}.
          </p>
        </>
      )}
    </Card>
  );
}
