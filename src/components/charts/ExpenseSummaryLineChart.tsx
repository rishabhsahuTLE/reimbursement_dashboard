import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../layout/Card';
import { Dropdown } from '../common/Dropdown';
import { ChartTooltip } from '../common/ChartTooltip';
import { formatINRCompact } from '../../utils/format';
import expenseTimeline from '../../data/expenseTimeline.json';
import topSpenders from '../../data/topSpenders.json';

type GroupBy = 'department' | 'employee';
type Granularity = 'monthly' | 'yearly';

const MAX_SERIES = 8;
const DEFAULT_DEPARTMENT_COUNT = 6;

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(key: string, granularity: Granularity): string {
  if (granularity === 'yearly') return key;
  const [year, month] = key.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} '${year.slice(2)}`;
}

interface Entity {
  key: string;
  label: string;
  total: number;
  series: number[];
}

export function ExpenseSummaryLineChart() {
  const [groupBy, setGroupBy] = useState<GroupBy>('department');
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [selected, setSelected] = useState<string[] | null>(null); // null = use default
  const [query, setQuery] = useState('');
  const [isolatedKey, setIsolatedKey] = useState<string | null>(null);

  const bucket = expenseTimeline[granularity];

  const entities: Entity[] = useMemo(() => {
    if (groupBy === 'department') {
      return bucket.byDepartment
        .map((d) => ({ key: d.department, label: d.department, total: d.series.reduce((s, v) => s + v, 0), series: d.series }))
        .sort((a, b) => b.total - a.total);
    }
    return bucket.byEmployee
      .map((e) => ({
        key: e.empCode,
        label: `${e.name} (${e.empCode})`,
        total: e.series.reduce((s, v) => s + v, 0),
        series: e.series,
      }))
      .sort((a, b) => b.total - a.total);
  }, [bucket, groupBy]);

  const colorByKey = useMemo(() => {
    const map = new Map<string, string>();
    entities.forEach((e, i) => map.set(e.key, `var(--series-${(i % 8) + 1})`));
    return map;
  }, [entities]);

  const defaultKeys = useMemo(() => {
    if (groupBy === 'department') return entities.slice(0, DEFAULT_DEPARTMENT_COUNT).map((e) => e.key);
    const topSpenderCodes = new Set(topSpenders.employees.slice(0, 10).map((e) => e.empCode));
    return entities.filter((e) => topSpenderCodes.has(e.key)).map((e) => e.key);
  }, [entities, groupBy]);

  const activeKeys = selected ?? defaultKeys;
  const activeEntities = entities.filter((e) => activeKeys.includes(e.key));
  const isolatedEntity = isolatedKey ? entities.find((e) => e.key === isolatedKey) ?? null : null;
  const displayEntities = isolatedEntity ? [isolatedEntity] : activeEntities;

  const chartData = bucket.periods.map((period, i) => {
    const row: Record<string, string | number> = { period: periodLabel(period, granularity) };
    displayEntities.forEach((e) => {
      row[e.key] = e.series[i];
    });
    return row;
  });

  const searchResults =
    query.trim().length > 0
      ? entities.filter((e) => !activeKeys.includes(e.key) && e.label.toLowerCase().includes(query.toLowerCase())).slice(0, 8)
      : [];

  function addEntity(key: string) {
    if (activeKeys.length >= MAX_SERIES) return;
    setSelected([...activeKeys, key]);
    setQuery('');
  }

  function removeEntity(key: string) {
    setSelected(activeKeys.filter((k) => k !== key));
    if (isolatedKey === key) setIsolatedKey(null);
  }

  function switchGroupBy(next: GroupBy) {
    setGroupBy(next);
    setSelected(null);
    setQuery('');
    setIsolatedKey(null);
  }

  return (
    <Card
      title="Expense summary"
      subtitle={`${groupBy === 'department' ? 'Department' : 'Employee'}-wise · ${granularity}`}
      span={7}
      toolbar={
        <>
          <Dropdown
            ariaLabel="Group by"
            value={groupBy}
            onChange={switchGroupBy}
            options={[
              { value: 'department', label: 'Department-wise' },
              { value: 'employee', label: 'Employee-wise' },
            ]}
          />
          <Dropdown
            ariaLabel="Granularity"
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
          />
        </>
      }
    >
      <div style={{ position: 'relative', marginBottom: 10 }}>
        <input
          type="text"
          className="search-input"
          placeholder={`Add another ${groupBy === 'department' ? 'department' : 'employee'}…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={activeKeys.length >= MAX_SERIES}
        />
        {searchResults.length > 0 && (
          <div
            className="card"
            style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, padding: 6, marginTop: 4 }}
          >
            {searchResults.map((e) => (
              <button
                key={e.key}
                type="button"
                onClick={() => addEntity(e.key)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  padding: '6px 8px',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  borderRadius: 6,
                }}
                onMouseEnter={(ev) => (ev.currentTarget.style.background = 'var(--surface-2)')}
                onMouseLeave={(ev) => (ev.currentTarget.style.background = 'none')}
              >
                {e.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {activeEntities.map((e) => (
          <span
            className={`chip${isolatedKey === e.key ? ' chip-active' : ''}`}
            key={e.key}
            onClick={() => setIsolatedKey(e.key)}
            title={`Show only ${e.label}`}
            style={{ cursor: 'pointer' }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                background: colorByKey.get(e.key),
                display: 'inline-block',
              }}
            />
            {e.label}
            <button
              type="button"
              aria-label={`Remove ${e.label}`}
              onClick={(ev) => {
                ev.stopPropagation();
                removeEntity(e.key);
              }}
            >
              ×
            </button>
          </span>
        ))}
        {activeKeys.length >= MAX_SERIES && <span className="caption">Max {MAX_SERIES} series — remove one to add another</span>}
      </div>

      {isolatedEntity && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span className="caption">Showing only:</span>
          <span className="chip">
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                background: colorByKey.get(isolatedEntity.key),
                display: 'inline-block',
              }}
            />
            {isolatedEntity.label}
            <button type="button" aria-label="Close isolated view" onClick={() => setIsolatedKey(null)}>
              ×
            </button>
          </span>
        </div>
      )}

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="period" tickLine={false} axisLine={{ stroke: 'var(--axis-line)' }} tick={{ fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => formatINRCompact(v)} />
          <Tooltip
            content={<ChartTooltip valueFormatter={(v) => formatINRCompact(v)} />}
            cursor={{ stroke: 'var(--axis-line)' }}
          />
          {displayEntities.length > 1 && (
            <Legend verticalAlign="top" align="right" height={28} wrapperStyle={{ fontSize: 11.5 }} />
          )}
          {displayEntities.map((e) => (
            <Line
              key={e.key}
              type="linear"
              dataKey={e.key}
              name={e.label}
              stroke={colorByKey.get(e.key)}
              strokeWidth={2}
              dot={{ r: 3, fill: colorByKey.get(e.key), stroke: 'var(--surface)', strokeWidth: 1 }}
              activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
