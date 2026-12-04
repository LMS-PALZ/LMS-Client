"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { adminPath } from "@ssu/config/portal-paths";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertBanner, DataTable } from "@ssu/ui";
import {
  useStudentAssessmentRecords,
  type StudentAssessmentRecord,
} from "@ssu/queries";
import { displayValue, readStaffName } from "@ssu/utils";
import { useStudentProgram } from "@/lib/use-student-program";

interface Props {
  studentId: string;
  studentName?: string;
  programId?: string;
  /** Used to find the program id when the student payload has none. */
  programTitle?: string;
  cohortName?: string;
}

type RecordState = "not-submitted" | "pending" | "graded" | "offline";

function recordState(record: StudentAssessmentRecord): RecordState {
  const sub = record.submission;
  if (!sub) return "not-submitted";
  if (String(sub.submissionSource ?? "").toLowerCase() === "offline") {
    return "offline";
  }
  return String(sub.status ?? "").toLowerCase() === "graded"
    ? "graded"
    : "pending";
}

const STATE_LABEL: Record<RecordState, string> = {
  "not-submitted": "Not submitted",
  pending: "Pending review",
  graded: "Graded",
  offline: "Graded offline",
};

const STATE_CLASS: Record<RecordState, string> = {
  "not-submitted": "bg-[#F1F5F9] text-[#64748B]",
  pending: "bg-[#E0F2FE] text-[#2563EB]",
  graded: "bg-[#DFF6E3] text-[#2F855A]",
  offline: "bg-[#FEF3C7] text-[#92400E]",
};

function formatDateTime(value?: string | null) {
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

/** Creation time from a Mongo ObjectId (its first 4 bytes are seconds). */
function idTime(id?: string) {
  return id && /^[0-9a-f]{24}$/i.test(id)
    ? parseInt(id.slice(0, 8), 16) * 1000
    : 0;
}

/** Newest first: latest grade or submission, else latest created assessment. */
function recordTime(record: StudentAssessmentRecord) {
  const sub = record.submission;
  const subTime = sub
    ? new Date(sub.gradedAt ?? sub.submittedAt ?? "").getTime()
    : NaN;
  return Number.isNaN(subTime) ? idTime(record.assessment._id) : subTime;
}

function formatDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function StudentAssessmentsTable({
  studentId,
  programId: programIdProp,
  programTitle,
  cohortName,
}: Props) {
  const router = useRouter();

  const {
    programId,
    isLoading: isProgramsLoading,
    hasCourse: needsLookup,
  } = useStudentProgram({ programId: programIdProp, programTitle, cohortName });

  const { data, isLoading, isError } = useStudentAssessmentRecords(
    programId,
    studentId,
  );

  const sortedRecords = useMemo(
    () => [...(data ?? [])].sort((a, b) => recordTime(b) - recordTime(a)),
    [data],
  );

  const detailHref = useCallback(
    (record: StudentAssessmentRecord) =>
      adminPath(`/students/${studentId}/assessments/${record.assessment._id}`),
    [studentId],
  );

  const columns = useMemo<ColumnDef<StudentAssessmentRecord, any>[]>(() => {
    return [
      {
        id: "assessment",
        header: "Assessment",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">
              {displayValue(row.original.assessment.title)}
            </p>
            {row.original.assessment.module ? (
              <p className="text-sm text-[#6B7280]">
                {row.original.assessment.module}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "due",
        header: "Due date",
        cell: ({ row }) =>
          displayValue(formatDate(row.original.assessment.dueDate)),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => {
          const state = recordState(row.original);
          const sub = row.original.submission;
          const grader = readStaffName(sub?.gradedBy);
          const when = formatDateTime(sub?.gradedAt);
          const byLine =
            state === "offline" || state === "graded"
              ? [grader ? `By ${grader}` : "", when].filter(Boolean).join(" · ")
              : "";
          return (
            <div>
              <span
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${STATE_CLASS[state]}`}
              >
                {STATE_LABEL[state]}
              </span>
              {byLine ? (
                <p className="mt-1.5 text-[12px] text-[#6B7280]">{byLine}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "score",
        header: "Score",
        cell: ({ row }) => {
          const score = row.original.submission?.score;
          const weight = Number(row.original.assessment.weight) || 0;
          if (score === null || score === undefined) return "N/A";
          return weight > 0 ? `${score}/${weight}` : String(score);
        },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Link
            href={detailHref(row.original)}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[14px] font-medium text-[#4E845F] hover:opacity-80"
          >
            View
            <ChevronRight className="h-4 w-4" />
          </Link>
        ),
      },
    ];
  }, [detailHref]);

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#E6EBF0] bg-white">
      <div className="flex flex-col gap-4 border-b p-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[22px] font-semibold">Assessments</h3>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Open an assessment to score or regrade it. Scores count toward the
            cumulative score.
          </p>
        </div>
      </div>

      <div className="p-4">
        {needsLookup && isProgramsLoading ? (
          <p className="p-4 text-[14px] text-[#6B7280]">Loading assessments…</p>
        ) : !programId ? (
          <AlertBanner variant="info">
            This student isn&apos;t enrolled in a course yet.
          </AlertBanner>
        ) : isError ? (
          <AlertBanner variant="error">
            Couldn&apos;t load assessments. Refresh and try again.
          </AlertBanner>
        ) : isLoading ? (
          <p className="p-4 text-[14px] text-[#6B7280]">Loading assessments…</p>
        ) : (
          <DataTable
            columns={columns}
            data={sortedRecords}
            onRowClick={(record) => router.push(detailHref(record))}
          />
        )}
      </div>
    </div>
  );
}
