import { adminPath } from "@ssu/config/portal-paths";

export const OFFLINE_ASSESSMENTS_PATH = "/students/offline-assessments";

export function offlineAssessmentHref(assessmentId: string) {
  return adminPath(`${OFFLINE_ASSESSMENTS_PATH}/${assessmentId}`);
}

export function formatShortDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** e.g. "Dec 4, 2026, 3:20 PM". */
export function formatDateTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Milliseconds for a date string, or 0 when missing or invalid. */
export function toTime(value?: unknown) {
  if (typeof value !== "string" || !value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}
