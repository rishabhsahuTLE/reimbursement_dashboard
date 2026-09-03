// Raw row shapes — only the columns the pipeline actually reads.
// The source sheets have 76 (Zing) / 19 (Quest2travel) columns total; the rest are
// approval-chain/internal-code noise never surfaced by any widget.

export interface RawZingRow {
  EmpCode: string | null;
  'Employee Name': string | null;
  Department: string | null;
  'BU Head': string | null;
  Designation: string | null;
  Location: string | null;
  'Claim Id': string | null;
  'Claim Type': string | null;
  'Claim Sub Type': string | null;
  'Claim Date': string | number | null;
  'Bill Amount': number | null;
  'Claim Amount': number | null;
  'Action Amount': number | null;
  'Claim Status Description': string | null;
  Grade: string | null;
  'Is Violation': string | null;
  'Bill No': string | number | null;
  'Booking Status': string | null;
  'Posting Status': string | null;
  [extra: string]: unknown;
}

export interface RawQuest2travelRow {
  'Travel Month': string | number | null;
  'Name of Passenger': string | null;
  Location: string | null;
  'Emp ID': string | null;
  'Nature of Transaction': string | null;
  Amounts: number | null;
  BU: string | null;
  [extra: string]: unknown;
}

export type ExpenseType = 'Air' | 'Hotel' | 'Rail' | 'Bus';
export type TransactionKind = 'Booking' | 'Debit' | 'Credit';

export interface NormalizedClaim {
  empCode: string;
  employeeName: string;
  department: string;
  designation: string;
  location: string;
  claimId: string;
  claimType: string;
  claimSubType: string;
  claimDate: Date;
  monthKey: string;
  yearKey: string;
  billAmount: number;
  claimAmount: number;
  actionAmount: number;
  claimStatus: string;
  grade: string;
  isViolation: boolean;
  billNo: string;
  bookingStatus: string;
  postingStatus: string;
}

export interface NormalizedBooking {
  empId: string;
  passengerName: string;
  location: string;
  bu: string;
  expenseType: ExpenseType;
  transactionKind: TransactionKind;
  amount: number;
  travelMonthKey: string;
}

// ---- Output JSON shapes (src/data/*.json), mirrored by hand in src/types/data.ts ----

export interface DepartmentSpendJson {
  generatedAt: string;
  byDepartment: {
    department: string;
    claimedTotal: number;
    approvedTotal: number;
    claimCount: number;
    travelAllocated: number;
    actualTotal: number;
    budget: number;
    budgetSource: 'real' | 'mock';
    // Present only when budgetSource === 'real': the FY26-27-year-to-date slice of
    // approved/travel-allocated/actual, scoped to the same months as `budget`, so the
    // bar being compared to a real budget figure isn't the all-time actualTotal above.
    ytdApprovedTotal?: number;
    ytdTravelAllocated?: number;
    ytdActualTotal?: number;
    budgetFYTotal?: number;
    budgetPeriodLabel?: string;
  }[];
  byBU: {
    bu: string;
    totalAmount: number;
    bookingCount: number;
    avgAmount: number;
    zingAllocated: number;
    actualTotal: number;
    budget: number;
    budgetSource: 'mock';
  }[];
}

export interface TopSpendersJson {
  generatedAt: string;
  employees: {
    empCode: string;
    name: string;
    department: string;
    designation: string;
    claimCount: number;
    totalClaimed: number;
    totalApproved: number;
    byClaimType: { claimType: string; count: number; totalApproved: number }[];
    claims: {
      claimId: string;
      claimDate: string;
      claimType: string;
      claimSubType: string;
      billAmount: number;
      actionAmount: number;
      claimStatus: string;
    }[];
  }[];
}

export interface ConsolidatedReportJson {
  generatedAt: string;
  rows: {
    claimId: string;
    empCode: string;
    employeeName: string;
    department: string;
    location: string;
    grade: string;
    claimType: string;
    claimSubType: string;
    monthKey: string;
    billAmount: number;
    claimAmount: number;
    actionAmount: number;
    claimStatus: string;
    isViolation: boolean;
    billNo: string;
    bookingStatus: string;
    postingStatus: string;
  }[];
}

export interface ClaimTypeDistributionJson {
  generatedAt: string;
  categories: {
    key: string;
    label: string;
    count: number;
    totalAmount: number;
    subTypes: { label: string; count: number; totalAmount: number }[];
  }[];
}

export interface ExpenseTimelineBucket {
  periods: string[];
  byDepartment: { department: string; series: number[] }[];
  byEmployee: { empCode: string; name: string; department: string; series: number[] }[];
}

export interface ExpenseTimelineJson {
  generatedAt: string;
  monthly: ExpenseTimelineBucket;
  yearly: ExpenseTimelineBucket;
}

export interface MonthlyTrendJson {
  generatedAt: string;
  months: string[];
  totalAmount: number[];
  pctChangeVsPrevMonth: (number | null)[];
}

export interface TravelDimensionRow {
  key: string;
  label: string;
  bookingCount: number;
  totalAmount: number;
  avgFare: number;
}

export interface TravelAnalyticsJson {
  generatedAt: string;
  byEmployee: TravelDimensionRow[];
  byMonth: TravelDimensionRow[];
  byLocation: TravelDimensionRow[];
  byExpenseType: TravelDimensionRow[];
  byTravelMode: TravelDimensionRow[];
}

export interface DataQualityJson {
  generatedAt: string;
  zing: { totalRows: number; skippedRows: number; issues: Record<string, number> };
  quest2travel: { totalRows: number; skippedRows: number; issues: Record<string, number> };
}
