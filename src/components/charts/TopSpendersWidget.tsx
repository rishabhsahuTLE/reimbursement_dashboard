import { useState } from 'react';
import { Card } from '../layout/Card';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { EmployeeDetailModal } from './EmployeeDetailModal';
import { formatINRCompact } from '../../utils/format';
import topSpenders from '../../data/topSpenders.json';
import type { TopSpender } from '../../types/data';

const columns: DataTableColumn<TopSpender>[] = [
  {
    key: 'name',
    label: 'Employee',
    sortValue: (e) => e.name,
    render: (e) => (
      <>
        <div>{e.name}</div>
        <div className="text-muted mono" style={{ fontSize: 11 }}>
          {e.empCode}
        </div>
      </>
    ),
  },
  { key: 'department', label: 'Department', sortValue: (e) => e.department },
  { key: 'designation', label: 'Designation', sortValue: (e) => e.designation || '—' },
  { key: 'claimCount', label: 'Claims', align: 'right', sortValue: (e) => e.claimCount },
  {
    key: 'totalClaimed',
    label: 'Total claimed',
    align: 'right',
    sortValue: (e) => e.totalClaimed,
    render: (e) => formatINRCompact(e.totalClaimed),
  },
  {
    key: 'totalApproved',
    label: 'Total approved',
    align: 'right',
    sortValue: (e) => e.totalApproved,
    render: (e) => formatINRCompact(e.totalApproved),
  },
];

export function TopSpendersWidget() {
  const [selectedEmpCode, setSelectedEmpCode] = useState<string | null>(null);
  const selected = topSpenders.employees.find((e) => e.empCode === selectedEmpCode) ?? null;

  return (
    <Card
      title="Employee-wise expense summary"
      subtitle={`All ${topSpenders.employees.length} employees, ranked by total approved amount`}
      span={12}
    >
      <DataTable
        columns={columns}
        rows={topSpenders.employees}
        getRowKey={(e) => e.empCode}
        onRowClick={(e) => setSelectedEmpCode(e.empCode)}
        defaultSort={{ key: 'totalApproved', direction: 'desc' }}
        defaultPageSize={25}
      />
      <p className="caption">Click an employee to see their full claim breakdown.</p>

      {selected && <EmployeeDetailModal employee={selected} onClose={() => setSelectedEmpCode(null)} />}
    </Card>
  );
}
