import { useState } from 'react';
import { Card } from '../layout/Card';
import { ToggleGroup } from '../common/ToggleGroup';
import { useAutoRotate } from '../../hooks/useAutoRotate';
import { formatINRCompact } from '../../utils/format';
import departmentSpend from '../../data/departmentSpend.json';

type View = 'department' | 'bu';

const UTILIZATION_THRESHOLD = 0.9;

interface AlertTile {
  key: string;
  name: string;
  budget: number;
  actualTotal: number;
  utilization: number;
  zingAmount: number;
  travelAmount: number;
}

const DEPARTMENT_TILES: AlertTile[] = departmentSpend.byDepartment
  .filter((r) => r.budget > 0 && r.actualTotal / r.budget >= UTILIZATION_THRESHOLD)
  .map((r) => ({
    key: r.department,
    name: r.department,
    budget: r.budget,
    actualTotal: r.actualTotal,
    utilization: r.actualTotal / r.budget,
    zingAmount: r.approvedTotal,
    travelAmount: r.travelAllocated,
  }))
  .sort((a, b) => b.utilization - a.utilization);

const BU_TILES: AlertTile[] = departmentSpend.byBU
  .filter((r) => r.budget > 0 && r.actualTotal / r.budget >= UTILIZATION_THRESHOLD)
  .map((r) => ({
    key: r.bu,
    name: r.bu,
    budget: r.budget,
    actualTotal: r.actualTotal,
    utilization: r.actualTotal / r.budget,
    zingAmount: r.zingAllocated,
    travelAmount: r.totalAmount,
  }))
  .sort((a, b) => b.utilization - a.utilization);

export function HighVolumeCarousel() {
  const [view, setView] = useState<View>('department');
  const tiles = view === 'department' ? DEPARTMENT_TILES : BU_TILES;
  const { index, goTo, next, prev, setPaused } = useAutoRotate(tiles.length, 5000);
  const tile = tiles[index] as AlertTile | undefined;
  const noun = view === 'department' ? 'departments' : 'BUs';

  function switchView(next: View) {
    setView(next);
    goTo(0);
  }

  return (
    <Card
      title="Budget utilization alerts"
      subtitle={`${tiles.length} ${noun} at or over 90% of (illustrative) budget`}
      span={4}
      toolbar={
        <ToggleGroup
          ariaLabel="Group by"
          value={view}
          onChange={switchView}
          options={[
            { value: 'department', label: 'Department' },
            { value: 'bu', label: 'BU' },
          ]}
        />
      }
    >
      {tile ? (
        <div className="ticket-carousel">
          <button type="button" className="ticket-nav ticket-nav-side" aria-label="Previous alert" onClick={prev}>
            ‹
          </button>
          <div
            className="ticket"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <div>
              <div className="card-title" style={{ fontSize: 16 }}>
                {tile.name}
              </div>
              <div className="ticket-code" style={{ marginTop: 3 }}>
                {view === 'department' ? 'DEPT' : 'BU'} № {String(index + 1).padStart(2, '0')} /{' '}
                {String(tiles.length).padStart(2, '0')}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, marginTop: 14 }}>
              <div>
                <div className="stat-value text-critical" style={{ fontSize: 22 }}>
                  {(tile.utilization * 100).toFixed(0)}%
                </div>
                <div className="caption" style={{ marginTop: 2 }}>
                  of budget used
                </div>
              </div>
              <div>
                <div className="stat-value" style={{ fontSize: 18 }}>
                  {formatINRCompact(tile.budget)}
                </div>
                <div className="caption" style={{ marginTop: 2 }}>
                  Budget (illustrative)
                </div>
              </div>
              <div>
                <div className="stat-value" style={{ fontSize: 18 }}>
                  {formatINRCompact(tile.actualTotal)}
                </div>
                <div className="caption" style={{ marginTop: 2 }}>
                  Actual spend
                </div>
              </div>
            </div>

            <hr className="ticket-perforation" />

            <div className="ticket-subtypes">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Zing (reimbursements)</td>
                    <td className="num">{formatINRCompact(tile.zingAmount)}</td>
                  </tr>
                  <tr>
                    <td>Quest2travel (travel)</td>
                    <td className="num">{formatINRCompact(tile.travelAmount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="ticket-dots" role="tablist" aria-label="Select alert">
              {tiles.map((t, i) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={t.name}
                  className={`ticket-dot${i === index ? ' active' : ''}`}
                  onClick={() => goTo(i)}
                />
              ))}
            </div>
          </div>
          <button type="button" className="ticket-nav ticket-nav-side" aria-label="Next alert" onClick={next}>
            ›
          </button>
        </div>
      ) : (
        <p className="caption">No {noun} are currently at or over 90% of their (illustrative) budget.</p>
      )}
      <p className="caption" style={{ marginTop: 10 }}>
        Budget is mocked for illustration (no real budget data exists) — see the Budget vs. Actual widget for the
        allocation methodology behind the Zing/Quest2travel split.
      </p>
    </Card>
  );
}
