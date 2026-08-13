import { Card } from '../layout/Card';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { formatINR } from '../../utils/format';
import consolidatedReport from '../../data/consolidatedReport.json';

type ReportRow = (typeof consolidatedReport.rows)[number];

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} '${year.slice(2)}`;
}

const columns: DataTableColumn<ReportRow>[] = [
  { key: 'claimId', label: 'Claim Id', sortValue: (r) => r.claimId },
  { key: 'empCode', label: 'EmpCode', sortValue: (r) => r.empCode },
  { key: 'employeeName', label: 'Employee', sortValue: (r) => r.employeeName },
  { key: 'department', label: 'Department', sortValue: (r) => r.department },
  { key: 'location', label: 'Location', sortValue: (r) => r.location },
  { key: 'grade', label: 'Grade', sortValue: (r) => r.grade },
  { key: 'claimType', label: 'Type', sortValue: (r) => r.claimType },
  { key: 'claimSubType', label: 'Sub Type', sortValue: (r) => r.claimSubType },
  {
    key: 'monthKey',
    label: 'Month',
    sortValue: (r) => r.monthKey,
    render: (r) => periodLabel(r.monthKey),
  },
  {
    key: 'billAmount',
    label: 'Bill ₹',
    align: 'right',
    sortValue: (r) => r.billAmount,
    render: (r) => formatINR(r.billAmount),
  },
  {
    key: 'claimAmount',
    label: 'Claim ₹',
    align: 'right',
    sortValue: (r) => r.claimAmount,
    render: (r) => formatINR(r.claimAmount),
  },
  {
    key: 'actionAmount',
    label: 'Approved ₹',
    align: 'right',
    sortValue: (r) => r.actionAmount,
    render: (r) => formatINR(r.actionAmount),
  },
  { key: 'claimStatus', label: 'Status', sortValue: (r) => r.claimStatus },
  {
    key: 'isViolation',
    label: 'Violation',
    sortValue: (r) => (r.isViolation ? 1 : 0),
    render: (r) => (
      <span className={r.isViolation ? 'text-critical' : 'text-muted'}>
        {r.isViolation ? 'Violated' : 'Not Violated'}
      </span>
    ),
  },
];

export function ConsolidatedReportTable() {
  return (
    <Card
      title="Consolidated report"
      subtitle={`${consolidatedReport.rows.length.toLocaleString('en-IN')} Zing claims · click a column to sort`}
      span={12}
    >
      <DataTable
        columns={columns}
        rows={consolidatedReport.rows}
        getRowKey={(r) => r.claimId}
        defaultSort={{ key: 'monthKey', direction: 'desc' }}
        defaultPageSize={25}
      />
    </Card>
  );
}
