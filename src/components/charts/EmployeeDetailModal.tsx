import { Modal } from '../common/Modal';
import { formatINR } from '../../utils/format';
import type { TopSpender } from '../../types/data';

export function EmployeeDetailModal({ employee, onClose }: { employee: TopSpender; onClose: () => void }) {
  return (
    <Modal title={employee.name} onClose={onClose}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
        <div className="mono text-muted" style={{ fontSize: 12 }}>
          {employee.empCode}
        </div>
        <div className="text-secondary" style={{ fontSize: 12 }}>
          {employee.department} · {employee.designation || 'Designation not on file'}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 28, marginBottom: 20 }}>
        <div>
          <div className="stat-value">{formatINR(employee.totalApproved)}</div>
          <div className="caption" style={{ marginTop: 2 }}>
            Total approved
          </div>
        </div>
        <div>
          <div className="stat-value" style={{ fontSize: 20 }}>
            {employee.claimCount}
          </div>
          <div className="caption" style={{ marginTop: 2 }}>
            Claims filed
          </div>
        </div>
        <div>
          <div className="stat-value" style={{ fontSize: 20 }}>
            {formatINR(employee.totalClaimed - employee.totalApproved)}
          </div>
          <div className="caption" style={{ marginTop: 2 }}>
            Withheld vs. claimed
          </div>
        </div>
      </div>

      <h3 className="card-title" style={{ fontSize: 13, marginBottom: 8 }}>
        By claim type
      </h3>
      <table className="data-table" style={{ marginBottom: 20 }}>
        <thead>
          <tr>
            <th>Claim type</th>
            <th className="num">Count</th>
            <th className="num">Approved</th>
          </tr>
        </thead>
        <tbody>
          {employee.byClaimType.map((row) => (
            <tr key={row.claimType}>
              <td>{row.claimType}</td>
              <td className="num">{row.count}</td>
              <td className="num">{formatINR(row.totalApproved)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="card-title" style={{ fontSize: 13, marginBottom: 8 }}>
        Claim history
      </h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Sub-type</th>
            <th className="num">Bill</th>
            <th className="num">Approved</th>
          </tr>
        </thead>
        <tbody>
          {employee.claims.map((c) => (
            <tr key={c.claimId}>
              <td className="mono">{c.claimDate}</td>
              <td>{c.claimType}</td>
              <td>{c.claimSubType}</td>
              <td className="num">{formatINR(c.billAmount)}</td>
              <td className="num">{formatINR(c.actionAmount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
