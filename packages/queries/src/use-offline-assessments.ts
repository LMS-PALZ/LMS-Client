import { useQuery } from "@tanstack/react-query";
import { getAllStaffAssessments } from "@ssu/api";
import type { StaffAssignment } from "@ssu/types";

/**
 * The create endpoint only accepts "file" or "url" assessments, and "url"
 * needs a valid link. Offline work has neither, so this link is sent. It is
 * also how offline assessments are told apart: the API has no offline flag,
 * and stores the link in `referenceMaterials[].link`.
 */
export const OFFLINE_ASSESSMENT_MARKER_LINK =
  "https://skillscaleup.org/?source=offline-assessment";

/** Link sent by offline assessments created before the marker existed. */
const LEGACY_OFFLINE_LINK = "https://skillscaleup.org";

function normalizeLink(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";
}

const OFFLINE_LINKS = new Set(
  [OFFLINE_ASSESSMENT_MARKER_LINK, LEGACY_OFFLINE_LINK].map(normalizeLink),
);

/** Whether an assessment was created as offline (carries an offline link). */
export function hasOfflineMarker(assessment: unknown): boolean {
  if (!assessment || typeof assessment !== "object") return false;
  const row = assessment as Record<string, unknown>;
  const links: unknown[] = [row.submissionLink];
  if (Array.isArray(row.referenceMaterials)) {
    for (const ref of row.referenceMaterials) {
      if (ref && typeof ref === "object") {
        const r = ref as Record<string, unknown>;
        links.push(r.link, r.url);
      }
    }
  }
  return links.some((link) => OFFLINE_LINKS.has(normalizeLink(link)));
}

export const offlineAssessmentKeys = {
  all: ["offline-assessments"] as const,
};

export interface OfflineAssessmentRow {
  assessment: StaffAssignment & { programId?: string };
  /** Students with a grade on this assessment, from the list's counts. */
  gradedCount: number;
}

const PAGE_LIMIT = 100;
/** Safety cap: 10 pages of 100 assessments. */
const MAX_PAGES = 10;

export function isOfflineSubmission(sub: {
  submissionSource?: unknown;
  submissionType?: unknown;
}): boolean {
  return (
    String(sub.submissionSource ?? "").toLowerCase() === "offline" ||
    String(sub.submissionType ?? "").toLowerCase() === "offline"
  );
}

/**
 * When an assessment was created: `createdAt` if sent, else the time in its
 * Mongo ObjectId (first 4 bytes are seconds since 1970).
 */
function createdTime(assessment: StaffAssignment): number {
  const raw = (assessment as unknown as Record<string, unknown>).createdAt;
  const fromField = typeof raw === "string" ? new Date(raw).getTime() : NaN;
  if (!Number.isNaN(fromField)) return fromField;
  const id = String(assessment._id ?? "");
  return /^[0-9a-f]{24}$/i.test(id) ? parseInt(id.slice(0, 8), 16) * 1000 : 0;
}

async function listAllAssessments(): Promise<StaffAssignment[]> {
  const all: StaffAssignment[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const res = await getAllStaffAssessments(page, PAGE_LIMIT);
    if (!res.ok) throw new Error(res.message);
    const items: StaffAssignment[] = Array.isArray(res.data?.assessments)
      ? res.data.assessments
      : [];
    all.push(...items);
    const totalPages = Number(res.data?.pagination?.totalPages ?? 1);
    if (items.length < PAGE_LIMIT || page >= totalPages) break;
  }
  return all;
}

/**
 * Every offline assessment, found by its offline link in the assessments
 * list: one request per 100 assessments, no per-assessment calls.
 */
export function useOfflineAssessments(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: offlineAssessmentKeys.all,
    queryFn: async (): Promise<OfflineAssessmentRow[]> => {
      const assessments = await listAllAssessments();
      return (
        assessments
          .filter((a) => {
            const status = String(a.status ?? "").toLowerCase();
            return status !== "draft" && hasOfflineMarker(a);
          })
          .map((assessment) => ({
            assessment,
            gradedCount: Number(assessment.submissions?.graded ?? 0) || 0,
            created: createdTime(assessment),
          }))
          // Newest first.
          .sort((a, b) => b.created - a.created)
          .map(({ created: _created, ...row }) => row)
      );
    },
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });
}
