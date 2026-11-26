export type UserRole = 'manager' | 'staff' | 'student';

export type MemberType = 'staff' | 'student';

export type BusinessType = 'educational_institute' | 'small_business';

export type ThemePreset =
  | 'mavi_guardian'
  | 'emerald_commerce'
  | 'royal_cobalt'
  | 'obsidian_slate';

export type AttendanceStatus = 'present' | 'late' | 'checked_out' | 'remote';

export type LeaveType = 'annual' | 'sick' | 'academic' | 'personal' | 'emergency';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export type DocumentCategory = 'policy' | 'lesson_plan' | 'report' | 'sop' | 'assignment' | 'memo';
export type DocumentStatus = 'draft' | 'published' | 'archived';

export type SyllabusStatus = 'planned' | 'in_progress' | 'completed';

export type HolidayCategory = 'public' | 'academic' | 'company' | 'regional';
export type HolidayAudience = 'all' | 'students' | 'staff';

export type PerformanceStatus = 'excelling' | 'on_track' | 'needs_support';

export type SupportedCurrency =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'TRY'
  | 'JPY'
  | 'AED'
  | 'INR'
  | 'CAD'
  | 'AUD'
  | 'SGD';

export type BaseCurrency = 'USD' | 'EUR' | 'GBP' | 'TRY';

export type SalesCategory =
  | 'tuition'
  | 'consulting'
  | 'merchandise'
  | 'training'
  | 'software'
  | 'services';

export type PaymentMethod =
  | 'wire_transfer'
  | 'card'
  | 'wise'
  | 'paypal'
  | 'cash'
  | 'invoice_net30';

export type PaymentStatus = 'paid' | 'pending' | 'overdue' | 'refunded';

export type NotificationType =
  | 'leave_submitted'
  | 'leave_decision'
  | 'holiday_update'
  | 'document_published'
  | 'attendance_alert'
  | 'sale_recorded';

export interface WorkspaceSettings {
  id: string;
  workspaceId: string;
  brandName: string;
  logoUrl: string;
  showMiniGuardian: boolean;
  businessType: BusinessType;
  themePreset: ThemePreset;
  restrictToAuthorizedEmails: boolean;
  adminEmail: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface AuthorizedEmail {
  id: string;
  email: string;
  displayName: string;
  assignedRole: UserRole;
  department: string;
  teamId?: string;
  teamName?: string;
  managerId?: string;
  managerName?: string;
  createdBy: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  id: string;
  uid: string;
  displayName: string;
  role: UserRole;
  department: string;
  memberCode: string;
  teamId?: string;
  teamName?: string;
  managerId?: string;
  managerName?: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  memberType: MemberType;
  department: string;
  date: string;
  loginTime: string;
  logoutTime: string;
  durationMinutes: number;
  status: AttendanceStatus;
  notes: string;
  teamId?: string;
  teamName?: string;
  managerId?: string;
  tenantAdminEmail?: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string;
  reviewNote: string;
  teamId?: string;
  teamName?: string;
  managerId?: string;
  managerName?: string;
  tenantAdminEmail?: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffDocument {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  category: DocumentCategory;
  department: string;
  content: string;
  version: string;
  status: DocumentStatus;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusModule {
  id: string;
  authorId: string;
  courseCode: string;
  courseTitle: string;
  moduleTitle: string;
  instructorName: string;
  department: string;
  term: string;
  totalUnits: number;
  completedUnits: number;
  targetDate: string;
  description: string;
  status: SyllabusStatus;
  tenantAdminEmail?: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Holiday {
  id: string;
  createdBy: string;
  title: string;
  date: string;
  endDate: string;
  category: HolidayCategory;
  appliesTo: HolidayAudience;
  notes: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentPerformance {
  id: string;
  recordedBy: string;
  studentName: string;
  studentCode: string;
  cohort: string;
  subject: string;
  term: string;
  attendanceRate: number;
  assessmentScore: number;
  projectScore: number;
  overallGrade: string;
  status: PerformanceStatus;
  remarks: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SalesTransaction {
  id: string;
  createdBy: string;
  invoiceNumber: string;
  clientName: string;
  clientCountry: string;
  itemDescription: string;
  category: SalesCategory;
  quantity: number;
  unitPrice: number;
  currency: SupportedCurrency;
  fxRateToBase: number;
  baseCurrency: BaseCurrency;
  amountOriginal: number;
  amountBase: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionDate: string;
  workspaceId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationEvent {
  id: string;
  recipientRole: 'all' | 'manager' | 'staff' | 'student';
  recipientId: string;
  actorId: string;
  actorName: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  workspaceId: string;
  createdAt?: unknown;
}

export interface Team {
  id: string;
  name: string;
  department: string;
  description: string;
  managerId: string;
  managerName: string;
  managerEmail: string;
  tenantAdminEmail?: string;
  workspaceId: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  channelName: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderDepartment: string;
  text: string;
  workspaceId: string;
  createdAt?: unknown;
}

export type ActiveTab =
  | 'overview'
  | 'attendance'
  | 'leave'
  | 'documents'
  | 'syllabus'
  | 'holidays'
  | 'performance'
  | 'sales'
  | 'chat'
  | 'team';
