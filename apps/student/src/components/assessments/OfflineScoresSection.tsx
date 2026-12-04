"use client";

import { cn } from "@ssu/utils";

/**
 * A grade an admin recorded for work done outside the platform.
 * Comes from GET /students/assessments/submissions; staff-only fields
 * (internal note, evidence) are never sent to students.
 */
export interface OfflineScore {
  id: string;
  title: string;
  module?: string;
  score: number | null;
  weight?: number;
  feedback?: string;
  gradedAt?: string;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function isOfflineSubmission(row: unknown): boolean {
  if (!row || typeof row !== "object") return false;
  const r = row as Record<string, unknown>;
  return (
    readString(r.submissionSource).toLowerCase() === "offline" ||
    readString(r.submissionType).toLowerCase() === "offline"
  );
}

export function toOfflineScore(row: unknown): OfflineScore | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const assessment =
    r.assessmentId && typeof r.assessmentId === "object"
      ? (r.assessmentId as Record<string, unknown>)
      : {};
  const id = readString(r._id) || readString(r.id);
  if (!id) return null;
  return {
    id,
    title: readString(assessment.title) || "Assessment",
    module: readString(assessment.module) || undefined,
    score: readNumber(r.score) ?? null,
    weight: readNumber(assessment.weight),
    feedback: readString(r.feedback) || undefined,
    gradedAt: readString(r.gradedAt) || undefined,
  };
}

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function OfflineScoresSection({
  scores,
  className,
}: {
  scores: OfflineScore[];
  className?: string;
}) {
  if (scores.length === 0) return null;

  return (
    <section
      className={cn(
        "rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:p-6",
        className,
      )}
    >
      <h2 className="text-[17px] font-bold text-neutral-900 sm:text-[18px]">
        Offline assessment scores
      </h2>
      <p className="mt-1 text-[13px] text-neutral-600 sm:text-[14px]">
        Scores your instructors recorded for work done outside the platform.
        They count toward your overall score.
      </p>

      <ul className="mt-4 divide-y divide-neutral-100">
        {scores.map((s) => {
          const graded = formatDate(s.gradedAt);
          return (
            <li
              key={s.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-semibold text-neutral-900">
                    {s.title}
                  </p>
                  <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                    Offline · recorded by staff
                  </span>
                </div>
                {s.module || graded ? (
                  <p className="text-[12px] text-neutral-500">
                    {[s.module, graded ? `Graded ${graded}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
                {s.feedback ? (
                  <p className="mt-2 rounded-lg bg-[#F8FAF8] p-3 text-[13px] leading-relaxed text-neutral-700">
                    {s.feedback}
                  </p>
                ) : null}
              </div>
              <p className="shrink-0 text-[16px] font-bold text-[#2D6A4F]">
                {s.score === null
                  ? "N/A"
                  : s.weight
                    ? `${s.score}/${s.weight}`
                    : s.score}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
