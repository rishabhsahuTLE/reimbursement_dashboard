import { useState } from 'react';
import { Card } from '../layout/Card';
import { EmployeeDetailModal } from './EmployeeDetailModal';
import { formatINRCompact } from '../../utils/format';
import topSpenders from '../../data/topSpenders.json';

export function TopSpendersWidget() {
  const [selectedEmpCode, setSelectedEmpCode] = useState<string | null>(null);
  const selected = topSpenders.top10.find((e) => e.empCode === selectedEmpCode) ?? null;

  return (
    <Card title="Top 10 spenders" subtitle="Ranked by total approved amount" span={5}>
      <table className="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Employee</th>
            <th>Department</th>
            <th className="num">Claims</th>
            <th className="num">Approved</th>
          </tr>
        </thead>
        <tbody>
          {topSpenders.top10.map((emp, i) => (
            <tr
              key={emp.empCode}
              className="row-clickable"
              tabIndex={0}
              role="button"
              aria-label={`View details for ${emp.name}`}
              onClick={() => setSelectedEmpCode(emp.empCode)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelectedEmpCode(emp.empCode);
              }}
            >
              <td className="text-muted mono">{i + 1}</td>
              <td>
                <div>{emp.name}</div>
                <div className="text-muted mono" style={{ fontSize: 11 }}>
                  {emp.empCode}
                </div>
              </td>
              <td className="text-secondary">{emp.department}</td>
              <td className="num">{emp.claimCount}</td>
              <td className="num">{formatINRCompact(emp.totalApproved)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="caption">Click an employee to see their full claim breakdown.</p>

      {selected && <EmployeeDetailModal employee={selected} onClose={() => setSelectedEmpCode(null)} />}
    </Card>
  );
}
