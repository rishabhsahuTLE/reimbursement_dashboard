import { useMemo, useState } from 'react';
import { Card } from '../layout/Card';
import { Dropdown } from '../common/Dropdown';
import { SingleMetricBarChart, type BarDatum } from '../common/SingleMetricBarChart';
import { formatINRCompact, formatNumber } from '../../utils/format';
import travelAnalytics from '../../data/travelAnalytics.json';
import type { TravelDimensionRow } from '../../types/data';

type Dimension = 'byEmployee' | 'byMonth' | 'byLocation' | 'byExpenseType' | 'byTravelMode';

const DIMENSION_OPTIONS: { value: Dimension; label: string }[] = [
  { value: 'byEmployee', label: 'Employee-wise' },
  { value: 'byMonth', label: 'Month-wise' },
  { value: 'byLocation', label: 'Location-wise' },
  { value: 'byExpenseType', label: 'Expense type-wise' },
  { value: 'byTravelMode', label: 'Travel mode-wise' },
];

const TOP_N: Partial<Record<Dimension, number>> = { byEmployee: 10, byLocation: 10 };

function toBarData(rows: TravelDimensionRow[]): BarDatum[] {
  return rows.map((r) => ({
    label: r.label,
    value: Math.round(r.avgFare),
    bookingCount: r.bookingCount,
    totalAmount: r.totalAmount,
  }));
}

export function TravelAnalyticsPanel() {
  const [dimension, setDimension] = useState<Dimension>('byExpenseType');

  const { rows, hiddenCount } = useMemo(() => {
    const all = travelAnalytics[dimension] as TravelDimensionRow[];
    const cap = TOP_N[dimension];
    if (!cap || all.length <= cap) return { rows: all, hiddenCount: 0 };
    const sorted = [...all].sort((a, b) => b.totalAmount - a.totalAmount);
    return { rows: sorted.slice(0, cap), hiddenCount: sorted.length - cap };
  }, [dimension]);

  const totalCount = (travelAnalytics[dimension] as TravelDimensionRow[]).length;

  return (
    <Card
      title="Travel analytics"
      subtitle="Quest2Travel — average fare"
      span={6}
      toolbar={
        <Dropdown ariaLabel="Breakdown by" value={dimension} onChange={setDimension} options={DIMENSION_OPTIONS} />
      }
    >
      <SingleMetricBarChart
        data={toBarData(rows)}
        valueFormatter={(v) => formatINRCompact(v)}
        color="var(--series-3)"
        height={260}
        renderTooltipExtra={(row) => [
          { label: 'Bookings', value: formatNumber(row.bookingCount as number) },
          { label: 'Total spend', value: formatINRCompact(row.totalAmount as number) },
        ]}
      />
      <p className="caption">
        Bars show average fare per booking.
        {hiddenCount > 0 ? ` Showing top ${rows.length} of ${totalCount} by total travel spend.` : ''}
        {dimension === 'byTravelMode' && ' Quest2travel has no distinct mode field, so this mirrors expense type.'}
      </p>
    </Card>
  );
}
