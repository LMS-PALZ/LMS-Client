"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ClipboardPlus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { adminPath } from "@ssu/config/portal-paths";
import {
  AlertBanner,
  Button,
  DataTable,
  GoBack,
  useAdminModal,
  usePageBreadcrumbs,
} from "@ssu/ui";
import {
  isOfflineSubmission,
  useAssessmentById,
  useSession,
} from "@ssu/queries";
import type { StaffAssignmentsubmitted } from "@ssu/types";
import { displayValue, readStaffName } from "@ssu/utils";
import { AdminStudentDetailSkeleton } from "@/components/skeletons";
import { canRecordOfflineGrades } from "@/lib/admin-roles";
import { GradeStudentOnAssessment } from "./GradeStudentOnAssessment";
import {
  OFFLINE_ASSESSMENTS_PATH,
  formatDateTime,
  formatShortDate,
  toTime,
} from "./format";

interface Props {
  assessmentId: string;
}

function readId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    return String(row._id ?? row.id ?? "");
  }
  return "";
}

function studentName(sub: StaffAssignmentsubmitted) {
  const s = sub.studentId as unknown as Record<string, unknown> | string;
  if (!s || typeof s !== "object") return "Student";
  return (
    [s.first_name ?? s.firstName, s.last_name ?? s.lastName]
      .filter(Boolean)
      .join(" ") || "Student"
  );
}

function studentEmail(sub: StaffAssignmentsubmitted) {
  const s = sub.studentId as unknown as Record<string, unknown> | string;
  return s && typeof s === "object" && typeof s.email === "string"
    ? s.email
    : "";
}

export function OfflineAssessmentStudents({ assessmentId }: Props) {
  const router = useRouter();
  const { data: user } = useSession();
  const { openModal, closeModal } = useAdminModal();
  const { data, isLoading, isError } = useAssessmentById(assessmentId);
  const canRecord = canRecordOfflineGrades(user?.role);

  const assessment = data?.assessment as
    | (Record<string, unknown> & {
        title?: string;
        module?: string;
        weight?: number;
        dueDate?: string;
        programTitle?: string;
      })
    | undefined;
  const submissions: StaffAssignmentsubmitted[] = useMemo(
    () =>
      // Newest grade or submission first.
      (Array.isArray(data?.studentsSubmits)
        ? [...data.studentsSubmits]
        : []
      ).sort(
        (a: StaffAssignmentsubmitted, b: StaffAssignmentsubmitted) =>
          toTime(b.gradedAt ?? b.submittedAt) -
          toTime(a.gradedAt ?? a.submittedAt),
      ),
    [data?.studentsSubmits],
  );

  const listHref = adminPath(OFFLINE_ASSESSMENTS_PATH);
  const title = assessment?.title?.trim() || "Assessment";
  const weight = Number(assessment?.weight) || 0;
  const programId = readId(assessment?.programId ?? assessment?.program);
  const programObj =
    assessment?.programId && typeof assessment.programId === "object"
      ? (assessment.programId as Record<string, unknown>)
      : null;
  const programTitle =
    assessment?.programTitle ||
    (typeof programObj?.title === "string" ? programObj.title : "");

  usePageBreadcrumbs([
    { label: "Students", href: adminPath("/students") },
    { label: "Offline assessments", href: listHref },
    { label: title },
  ]);

  const gradedStudentIds = useMemo(
    () => new Set(submissions.map((s) => readId(s.studentId)).filter(Boolean)),
    [submissions],
  );

  const columns = useMemo<ColumnDef<StaffAssignmentsubmitted, any>[]>(
    () => [
      {
        id: "student",
        header: "Student",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{studentName(row.original)}</p>
            {studentEmail(row.original) ? (
              <p className="text-sm text-[#6B7280]">
                {studentEmail(row.original)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "source",
        header: "Recorded",
        cell: ({ row }) =>
          isOfflineSubmission(row.original) ? (
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-medium text-[#92400E]">
              Offline
            </span>
          ) : (
            <span className="rounded-full bg-[#E0F2FE] px-3 py-1 text-[12px] font-medium text-[#2563EB]">
              Online
            </span>
          ),
      },
      {
        id: "score",
        header: "Score",
        cell: ({ row }) => {
          const score = row.original.score;
          if (score === null || score === undefined) return "N/A";
          return weight > 0 ? `${score}/${weight}` : String(score);
        },
      },
      {
        id: "graded",
        header: "Graded",
        cell: ({ row }) => {
          const by = readStaffName(row.original.gradedBy);
          const when = formatDateTime(row.original.gradedAt);
          return displayValue(
            [by ? `By ${by}` : "", when].filter(Boolean).join(" · "),
          );
        },
      },
      {
        id: "actions",
        header: "",
        cell: () => (
          <span className="inline-flex items-center gap-1 text-[14px] font-medium text-[#4E845F]">
            View
            <ChevronRight className="h-4 w-4" />
          </span>
        ),
      },
    ],
    [weight],
  );

  const openGrade = () =>
    openModal(
      "Grade a student",
      <GradeStudentOnAssessment
        assessmentId={assessmentId}
        assessmentTitle={title}
        weight={weight}
        programId={programId}
        programTitle={programTitle}
        gradedStudentIds={gradedStudentIds}
        onClose={closeModal}
      />,
    );

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <GoBack fallbackHref={listHref} />
        <AdminStudentDetailSkeleton />
      </div>
    );
  }

  if (isError || !assessment) {
    return (
      <div className="space-y-4">
        <GoBack fallbackHref={listHref} />
        <AlertBanner variant="error">
          Couldn&apos;t load this assessment. Go back and try again.
        </AlertBanner>
      </div>
    );
  }

  const meta = [
    programTitle,
    assessment.module,
    formatShortDate(assessment.dueDate),
    weight > 0 ? `Weight ${weight}` : "",
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <GoBack fallbackHref={listHref} />
      <section className="flex flex-col gap-6 rounded-[18px] bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-[22px] font-semibold">{title}</h2>
            {meta.length ? (
              <p className="mt-1 text-[14px] text-[#6B7280]">
                {meta.join(" · ")}
              </p>
            ) : null}
          </div>
          {canRecord ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={openGrade}
              className="flex shrink-0 items-center gap-2 rounded-[30px] py-2 text-[var(--color-surface)]"
            >
              <ClipboardPlus size={18} />
              Grade a student
            </Button>
          ) : null}
        </div>

        <DataTable
          columns={columns}
          data={submissions}
          getRowId={(row) => row._id}
          onRowClick={(row) => {
            const sid = readId(row.studentId);
            if (sid) {
              router.push(
                adminPath(`/students/${sid}/assessments/${assessmentId}`),
              );
            }
          }}
          emptyMessage="No students graded on this assessment yet."
        />
      </section>
    </div>
  );
}
