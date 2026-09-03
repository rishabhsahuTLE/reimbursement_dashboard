// Mirrors the output JSON shapes produced by data-prep/lib/types.ts.
// Kept in sync by hand — small, stable surface.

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

export interface TopSpenderClaim {
  claimId: string;
  claimDate: string;
  claimType: string;
  claimSubType: string;
  billAmount: number;
  actionAmount: number;
  claimStatus: string;
}

export interface TopSpender {
  empCode: string;
  name: string;
  department: string;
  designation: string;
  claimCount: number;
  totalClaimed: number;
  totalApproved: number;
  byClaimType: { claimType: string; count: number; totalApproved: number }[];
  claims: TopSpenderClaim[];
}

export interface TopSpendersJson {
  generatedAt: string;
  employees: TopSpender[];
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
