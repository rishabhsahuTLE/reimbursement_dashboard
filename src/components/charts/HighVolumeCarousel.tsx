import { Card } from '../layout/Card';
import { useAutoRotate } from '../../hooks/useAutoRotate';
import { formatINRCompact, formatNumber } from '../../utils/format';
import highVolumeClaims from '../../data/highVolumeClaims.json';

const tiles = highVolumeClaims.tiles;

export function HighVolumeCarousel() {
  const { index, goTo, next, prev, setPaused } = useAutoRotate(tiles.length, 5000);
  const tile = tiles[index];

  return (
    <Card title="High-volume reimbursements" subtitle="Top 5 claim types by transaction count" span={4}>
      <div className="ticket-carousel">
        <button
          type="button"
          className="ticket-nav ticket-nav-side"
          aria-label="Previous claim type"
          onClick={prev}
        >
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
              {tile.claimType}
            </div>
            <div className="ticket-code" style={{ marginTop: 3 }}>
              CLAIM TYPE № {String(index + 1).padStart(2, '0')} / {String(tiles.length).padStart(2, '0')}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 24, marginTop: 14 }}>
            <div>
              <div className="stat-value">{formatNumber(tile.claimCount)}</div>
              <div className="caption" style={{ marginTop: 2 }}>
                Claims filed
              </div>
            </div>
            <div>
              <div className="stat-value" style={{ fontSize: 20 }}>
                {formatINRCompact(tile.totalAmount)}
              </div>
              <div className="caption" style={{ marginTop: 2 }}>
                Total approved
              </div>
            </div>
          </div>

          <hr className="ticket-perforation" />

          <div className="ticket-subtypes">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sub-type</th>
                  <th className="num">Count</th>
                  <th className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {tile.subTypes.slice(0, 5).map((s) => (
                  <tr key={s.claimSubType}>
                    <td>{s.claimSubType}</td>
                    <td className="num">{s.count}</td>
                    <td className="num">{formatINRCompact(s.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ticket-dots" role="tablist" aria-label="Select claim type">
            {tiles.map((t, i) => (
              <button
                key={t.claimType}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={t.claimType}
                className={`ticket-dot${i === index ? ' active' : ''}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </div>
        <button type="button" className="ticket-nav ticket-nav-side" aria-label="Next claim type" onClick={next}>
          ›
        </button>
      </div>
    </Card>
  );
}
