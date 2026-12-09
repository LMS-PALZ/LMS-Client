/**
 * Display name for a populated staff reference (e.g. a submission's
 * `gradedBy`). Accepts camelCase or snake_case names, then falls back to
 * email. Returns "" for ids or unknown shapes.
 */
export function readStaffName(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const row = value as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const full = [
    str(row.firstName) || str(row.first_name),
    str(row.lastName) || str(row.last_name),
  ]
    .filter(Boolean)
    .join(" ");
  return full || str(row.name) || str(row.email);
}

/**
 * Whether a submission already has a grade: status "graded" (or "recorded"),
 * any offline record, or a score set.
 */
export function isSubmissionGraded(submission: {
  status?: unknown;
  submissionSource?: unknown;
  score?: unknown;
}): boolean {
  const status = String(submission.status ?? "").toLowerCase();
  if (status === "graded" || status === "recorded") return true;
  if (String(submission.submissionSource ?? "").toLowerCase() === "offline") {
    return true;
  }
  return typeof submission.score === "number";
}

/**
 * Staff-only evidence on an offline grade. The API sends `internalEvidence`
 * (with null fields when there is none); older code expected `evidence`.
 */
export function readSubmissionEvidence(submission: {
  internalEvidence?: unknown;
  evidence?: unknown;
}): {
  url: string;
  originalName?: string;
  fileType?: string;
  fileSizeMb?: number;
} | null {
  for (const raw of [submission.internalEvidence, submission.evidence]) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    if (typeof row.url !== "string" || !row.url.trim()) continue;
    return {
      url: row.url,
      originalName:
        typeof row.originalName === "string" ? row.originalName : undefined,
      fileType: typeof row.fileType === "string" ? row.fileType : undefined,
      fileSizeMb:
        typeof row.fileSizeMb === "number" ? row.fileSizeMb : undefined,
    };
  }
  return null;
}
