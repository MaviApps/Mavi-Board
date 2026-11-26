/**
 * Validation constraints synchronized 1:1 with firebase-blueprint.json & firestore.rules.
 */

export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  DISPLAY_NAME_MAX: 80,
  DEPARTMENT_MAX: 60,
  MEMBER_CODE_MAX: 32,
  EMAIL_MAX: 120,
  PHONE_MAX: 32,
  TIME_MAX: 32,
  NOTES_MAX: 240,
  LEAVE_REASON_MIN: 3,
  LEAVE_REASON_MAX: 500,
  REVIEW_NOTE_MAX: 300,
  DOC_TITLE_MIN: 2,
  DOC_TITLE_MAX: 140,
  DOC_CONTENT_MAX: 10000,
  DOC_VERSION_MAX: 20,
  COURSE_CODE_MAX: 24,
  COURSE_TITLE_MAX: 120,
  MODULE_TITLE_MAX: 140,
  TERM_MAX: 40,
  SYLLABUS_DESC_MAX: 1000,
  HOLIDAY_TITLE_MAX: 100,
  HOLIDAY_NOTES_MAX: 300,
  STUDENT_CODE_MAX: 32,
  SUBJECT_MAX: 80,
  REMARKS_MAX: 400,
  INVOICE_NO_MAX: 32,
  CLIENT_NAME_MAX: 100,
  CLIENT_COUNTRY_MAX: 60,
  ITEM_DESC_MAX: 240,
  NOTIF_TITLE_MAX: 120,
  NOTIF_MSG_MAX: 360,
  BRAND_NAME_MAX: 80,
  LOGO_URL_MAX: 200000,
  TEAM_NAME_MIN: 2,
  TEAM_NAME_MAX: 80,
  TEAM_DESC_MAX: 300,
  CHAT_TEXT_MAX: 1000,
} as const;

export function emailToDocId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 120) || 'email_user';
}

export function sanitizeString(value: string, maxLength: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

export function sanitizeDate(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (BLUEPRINT_LIMITS.DATE_REGEX.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || 'id_default';
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentClockTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function computeMinutesBetween(startHHMM: string, endHHMM: string): number {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => !Number.isFinite(n))) return 0;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return clampNumber(diff >= 0 ? diff : 0, 0, 1440);
}

export function calculateDaysInclusive(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return clampNumber(diffDays, 1, 365);
}
