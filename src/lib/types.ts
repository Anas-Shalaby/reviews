export type Locale = 'ar' | 'en';
export type Role = 'admin' | 'manager' | 'viewer';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved' | 'flagged';

export const SERVICE_KEYS = ['speed', 'staff', 'availability', 'cleanliness'] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export const TAG_KEYS = [
  'speed',
  'staff',
  'availability',
  'cleanliness',
  'pricing',
  'waiting',
  'consultation',
  'digital',
] as const;
export type TagKey = (typeof TAG_KEYS)[number];

export const STATUSES: FeedbackStatus[] = ['new', 'reviewed', 'resolved', 'flagged'];

export interface Branch {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackItem {
  id: number;
  branchId: number;
  branchNameAr: string;
  branchNameEn: string;
  branchCode: string;
  overall: number;
  speed: number;
  staff: number;
  availability: number;
  cleanliness: number;
  comment: string | null;
  tags: string[];
  status: FeedbackStatus;
  customerName: string | null;
  customerPhone: string | null;
  actionTaken: string | null;
  actionAt: string | null;
  actionBy: string | null;
  createdAt: string;
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface TeamMember extends SessionUser {
  isActive: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface KioskSettings {
  inactivitySeconds: number;
  thankYouSeconds: number;
}

export interface RangeMeta {
  from: string;
  to: string;
  days: number;
  prevFrom: string;
  prevTo: string;
  value: string;
}

export interface KpiValue {
  value: number;
  prev: number;
  delta: number | null;
}

export interface TrendPoint {
  date: string;
  avg: number | null;
  count: number;
  positive: number | null;
}

export interface BranchAnalytics {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  isActive: boolean;
  avg: number | null;
  count: number;
  prevCount: number;
  positive: number | null;
  negative: number | null;
  avgDelta: number | null;
  services: Record<ServiceKey, number | null>;
  spark: number[];
}

export interface AnalyticsData {
  range: RangeMeta;
  kpis: {
    total: KpiValue;
    avg: KpiValue;
    positive: KpiValue;
    negative: KpiValue;
    today: KpiValue;
    activeBranches: { value: number; total: number; newInRange: number };
  };
  trend: TrendPoint[];
  volume: { date: string; count: number }[];
  distribution: { rating: number; count: number }[];
  services: { key: ServiceKey; avg: number | null }[];
  branches: BranchAnalytics[];
  tags: { tag: string; count: number; negative: number }[];
  monthly: { month: string; avg: number | null; count: number; positive: number | null }[];
  weekday: { weekday: number; count: number; avg: number | null }[];
  timeSlots: { slot: 'morning' | 'afternoon' | 'evening'; count: number }[];
  weekHeatmap: { weekday: number; slot: 'morning' | 'afternoon' | 'evening'; count: number }[];
}

export interface FeedbackListResponse {
  items: FeedbackItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: { total: number; avg: number | null; positive: number; negative: number };
  statusCounts: Record<FeedbackStatus, number>;
}

export interface ReportSummary {
  range: { from: string; to: string; days: number };
  branch: { id: number; nameAr: string; nameEn: string; code: string } | null;
  totals: {
    total: number;
    avg: number | null;
    positive: number;
    negative: number;
    neutral: number;
    prevTotal: number;
    prevAvg: number | null;
  };
  distribution: { rating: number; count: number; pct: number }[];
  services: { key: ServiceKey; avg: number | null }[];
  branches: {
    id: number;
    code: string;
    nameAr: string;
    nameEn: string;
    count: number;
    avg: number | null;
    positive: number | null;
    negative: number | null;
  }[];
  tags: { tag: string; count: number }[];
  comments: FeedbackItem[];
  generatedAt: string;
  /** Present only for `type=detailed`: latest records (max 200) for print / preview tables. */
  records?: FeedbackItem[];
}
