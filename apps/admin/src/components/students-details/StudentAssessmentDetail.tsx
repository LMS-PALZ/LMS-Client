"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ExternalLink,
  FileText,
  Link2,
  Lock,
  MessageSquare,
} from "lucide-react";
import {
  AlertBanner,
  Button,
  GoBack,
  GradeSubmissionForm,
  useAdminModal,
  usePageBreadcrumbs,
} from "@ssu/ui";
import { useAssessmentById, useSession, useStudentDetails } from "@ssu/queries";
import type { StaffAssignmentsubmitted } from "@ssu/types";
import {
  EMPTY_DISPLAY,
  isSubmissionGraded,
  readStaffName,
  readSubmissionEvidence,
} from "@ssu/utils";
import { adminPath } from "@ssu/config/portal-paths";
import { AdminStudentDetailSkeleton } from "@/components/skeletons";
import { canGradeAssessments, canRecordOfflineGrades } from "@/lib/admin-roles";
import { OfflineGradeForm } from "./OfflineGradeForm";

interface Props {
  studentId: string;
  assessmentId: string;
}

type RecordState = "not-submitted" | "pending" | "graded" | "offline";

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

function recordState(sub: StaffAssignmentsubmitted | null): RecordState {
  if (!sub) return "not-submitted";
  if (String(sub.submissionSource ?? "").toLowerCase() === "offline") {
    return "offline";
  }
  return isSubmissionGraded(sub) ? "graded" : "pending";
}

function submissionStudentId(sub: StaffAssignmentsubmitted): string {
  const raw = sub.studentId as unknown;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    return String(obj._id ?? obj.id ?? "");
  }
  return "";
}

function formatDate(value?: string | null, withTime = false) {
  if (!value) return EMPTY_DISPLAY;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_DISPLAY;
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function capitalize(value?: string | null) {
  const v = String(value ?? "").trim();
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : EMPTY_DISPLAY;
}

function Card({
  title,
  icon,
  children,
  className = "",
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[24px] border border-[#E6EBF0] bg-white p-6 ${className}`}
    >
      <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#1D1D1D]">
        {icon}
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-[13px] text-[#6B7280]">{label}</p>
      <div className="mt-1 text-[14px] font-medium text-[#1D1D1D]">{value}</div>
    </div>
  );
}

function FileRow({
  icon,
  name,
  meta,
  href,
}: {
  icon: ReactNode;
  name: string;
  meta?: string;
  href: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] p-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F8FAFC] text-[#6B7280]">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-[#1D1D1D]">
            {name}
          </p>
          {meta ? <p className="text-[12px] text-[#9CA3AF]">{meta}</p> : null}
        </div>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#4E845F] hover:opacity-80"
      >
        Open
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}

function TextBlock({ text, empty }: { text?: string | null; empty: string }) {
  const value = text?.trim();
  return value ? (
    <p className="whitespace-pre-wrap rounded-[12px] bg-[#F8FAFC] p-4 text-[14px] leading-6 text-[#475569]">
      {value}
    </p>
  ) : (
    <p className="text-[14px] text-[#9CA3AF]">{empty}</p>
  );
}

export function StudentAssessmentDetail({ studentId, assessmentId }: Props) {
  const { data: user } = useSession();
  const { openModal, closeModal } = useAdminModal();
  const { data: student } = useStudentDetails(studentId);
  const { data, isLoading, isError } = useAssessmentById(assessmentId);

  const assessment = data?.assessment;
  const submissions: StaffAssignmentsubmitted[] = Array.isArray(
    data?.studentsSubmits,
  )
    ? data.studentsSubmits
    : [];
  const sub =
    submissions.find((s) => submissionStudentId(s) === studentId) ?? null;
  const state = recordState(sub);

  const studentName =
    `${student?.firstName ?? ""} ${student?.lastName ?? ""}`.trim() ||
    "Student";
  const studentHref = adminPath(`/students/${studentId}`);
  const weight = Number(assessment?.weight) || 0;
  const canGrade = canGradeAssessments(user?.role);
  const canRecordOffline = canRecordOfflineGrades(user?.role);
  const evidence = sub ? readSubmissionEvidence(sub) : null;
  const isOffline = state === "offline";

  // gradedBy is an id unless the API populates it.
  const graderName = (() => {
    if (!sub?.gradedBy) return "";
    const populated = readStaffName(sub.gradedBy);
    if (populated) return populated;
    return user?.id && String(sub.gradedBy) === String(user.id) ? "You" : "";
  })();

  usePageBreadcrumbs([
    { label: "Students", href: adminPath("/students") },
    { label: studentName, href: studentHref },
    { label: assessment?.title?.trim() || "Assessment" },
  ]);

  const openGrade = () => {
    if (!sub) return;
    openModal(
      state === "pending" ? "Grade Submission" : "Regrade Submission",
      <GradeSubmissionForm
        assessmentId={assessmentId}
        submissionId={sub._id}
        studentId={studentId}
        studentName={studentName}
        submittedAt={sub.submittedAt}
        status={sub.status}
        score={sub.score}
        feedback={sub.feedback}
        comment={sub.comment}
        weight={weight}
        file={sub.file?.url ? sub.file : undefined}
        submissionLink={sub.submissionLink}
        submissionSource={sub.submissionSource}
        internalNote={sub.internalNote}
        evidence={evidence}
        gradedAt={sub.gradedAt}
        gradedBy={sub.gradedBy}
        onClose={closeModal}
        canGrade={canGrade}
      />,
    );
  };

  const openRecord = () =>
    openModal(
      "Record offline score",
      <OfflineGradeForm
        assessmentId={assessmentId}
        assessmentTitle={assessment?.title ?? "Assessment"}
        studentId={studentId}
        studentName={studentName}
        weight={weight}
        onClose={closeModal}
      />,
    );

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <GoBack fallbackHref={studentHref} />
        <AdminStudentDetailSkeleton />
      </div>
    );
  }

  if (isError || !assessment) {
    return (
      <div className="space-y-4">
        <GoBack fallbackHref={studentHref} />
        <AlertBanner variant="error">
          Couldn&apos;t load this assessment. Go back and try again.
        </AlertBanner>
      </div>
    );
  }

  const percent =
    sub?.score !== null && sub?.score !== undefined && weight > 0
      ? Math.round((Number(sub.score) / weight) * 100)
      : null;

  const primaryAction =
    state === "not-submitted" ? (
      canRecordOffline ? (
        <Button
          type="button"
          variant="primary"
          className="rounded-full text-[var(--color-surface)]"
          onClick={openRecord}
        >
          Record score
        </Button>
      ) : null
    ) : canGrade &&
      state !==
        "pending" ? // Regrade is hidden for now. Restore by removing this branch:
    // <Button
    //   type="button"
    //   variant="primary"
    //   className="rounded-full text-[var(--color-surface)]"
    //   onClick={openGrade}
    // >
    //   Regrade
    // </Button>
    null : (
      <Button
        type="button"
        variant="primary"
        className="rounded-full text-[var(--color-surface)]"
        onClick={openGrade}
      >
        {!canGrade ? "View grade" : "Grade"}
      </Button>
    );

  const references = (assessment.referenceMaterials ?? []) as Array<{
    file?: { url?: string | null; originalName?: string | null } | null;
    link?: string | null;
  }>;
  const stats = assessment.submissions ?? {};

  return (
    <div className="space-y-5">
      <GoBack fallbackHref={studentHref} />

      {/* Header */}
      <section className="rounded-[24px] border border-[#E6EBF0] bg-[#F8FAF8] p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${STATE_CLASS[state]}`}
              >
                {STATE_LABEL[state]}
              </span>
              {assessment.module ? (
                <span className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-[#475569]">
                  {assessment.module}
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-[24px] font-bold text-[#202124]">
              {assessment.title}
            </h1>
            <p className="mt-1 text-[14px] text-[#6B7280]">
              <Link href={studentHref} className="hover:underline">
                {studentName}
              </Link>
              {student?.email ? ` · ${student.email}` : ""}
            </p>
          </div>
          <div className="shrink-0">{primaryAction}</div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-4">
          <Field
            label="Score"
            value={
              <span className="text-[22px] font-bold text-[#2D6A4F]">
                {sub?.score !== null && sub?.score !== undefined
                  ? `${sub.score}/${weight || "?"}`
                  : "N/A"}
              </span>
            }
          />
          <Field
            label="Percentage"
            value={percent !== null ? `${percent}%` : EMPTY_DISPLAY}
          />
          <Field label="Graded on" value={formatDate(sub?.gradedAt, true)} />
          <Field
            label="Graded by"
            value={sub?.gradedAt ? graderName || "Staff" : EMPTY_DISPLAY}
          />
        </div>
        {percent !== null ? (
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#E4EAF2]">
            <div
              className="h-full rounded-full bg-[#43B04A]"
              style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
            />
          </div>
        ) : null}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* The student's record */}
        <Card
          title={isOffline ? "Offline record" : "Submission"}
          icon={<FileText className="h-4 w-4 text-[#6B7280]" />}
        >
          {state === "not-submitted" ? (
            <p className="text-[14px] text-[#6B7280]">
              {studentName} hasn&apos;t submitted this assessment.
              {canRecordOffline
                ? " If they did it offline, record their score."
                : ""}
            </p>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Source"
                  value={isOffline ? "Offline (recorded by staff)" : "Online"}
                />
                <Field
                  label={isOffline ? "Recorded on" : "Submitted on"}
                  value={formatDate(sub?.submittedAt, true)}
                />
              </div>

              {sub?.file?.url ? (
                <FileRow
                  icon={<FileText className="h-5 w-5" />}
                  name={sub.file.originalName || "Submitted file"}
                  meta={[
                    sub.file.fileSizeMb ? `${sub.file.fileSizeMb} MB` : "",
                    sub.file.fileType?.toUpperCase() ?? "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  href={sub.file.url}
                />
              ) : null}
              {sub?.submissionLink ? (
                <FileRow
                  icon={<Link2 className="h-5 w-5" />}
                  name={sub.submissionLink}
                  href={sub.submissionLink}
                />
              ) : null}

              {!isOffline ? (
                <div>
                  <p className="mb-2 text-[13px] text-[#6B7280]">
                    Student&apos;s comment
                  </p>
                  <TextBlock text={sub?.comment} empty="No comment." />
                </div>
              ) : null}
            </div>
          )}
        </Card>

        {/* Feedback the student sees */}
        <Card
          title="Feedback to student"
          icon={<MessageSquare className="h-4 w-4 text-[#6B7280]" />}
        >
          <TextBlock
            text={sub?.feedback}
            empty={
              state === "not-submitted"
                ? "Not graded yet."
                : "No feedback given."
            }
          />
        </Card>

        {/* Staff-only */}
        {isOffline ? (
          <Card
            title="Staff only"
            icon={<Lock className="h-4 w-4 text-[#6B7280]" />}
            className="lg:col-span-2"
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-[13px] text-[#6B7280]">Internal note</p>
                <TextBlock text={sub?.internalNote} empty="No internal note." />
              </div>
              <div>
                <p className="mb-2 text-[13px] text-[#6B7280]">Evidence</p>
                {evidence ? (
                  <FileRow
                    icon={<FileText className="h-5 w-5" />}
                    name={evidence.originalName || "Evidence"}
                    meta={[
                      evidence.fileSizeMb ? `${evidence.fileSizeMb} MB` : "",
                      evidence.fileType?.toUpperCase() ?? "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    href={evidence.url}
                  />
                ) : (
                  <p className="text-[14px] text-[#9CA3AF]">
                    No evidence uploaded.
                  </p>
                )}
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      {/* About the assessment */}
      <Card title="About this assessment">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Due date" value={formatDate(assessment.dueDate)} />
          <Field label="Weight" value={weight || EMPTY_DISPLAY} />
          <Field label="Status" value={capitalize(assessment.status)} />
          <Field
            label="Submission type"
            value={capitalize(assessment.submissionType)}
          />
          <Field
            label="Created"
            value={formatDate(assessment.createdAt, true)}
          />
          <Field
            label="Last updated"
            value={formatDate(assessment.updatedAt, true)}
          />
          <Field
            label="Class submissions"
            value={`${stats.submitted ?? 0} of ${stats.total ?? 0}`}
          />
          <Field
            label="Graded / pending"
            value={`${stats.graded ?? 0} / ${stats.pendingReview ?? 0}`}
          />
        </div>

        <div className="mt-6">
          <p className="mb-2 text-[13px] text-[#6B7280]">Instructions</p>
          <TextBlock text={assessment.instructions} empty="No instructions." />
        </div>

        {references.some((r) => r.link || r.file?.url) ? (
          <div className="mt-6 space-y-2">
            <p className="text-[13px] text-[#6B7280]">Reference materials</p>
            {references.map((r, i) =>
              r.file?.url ? (
                <FileRow
                  key={i}
                  icon={<FileText className="h-5 w-5" />}
                  name={r.file.originalName || "Reference file"}
                  href={r.file.url}
                />
              ) : r.link ? (
                <FileRow
                  key={i}
                  icon={<Link2 className="h-5 w-5" />}
                  name={r.link}
                  href={r.link}
                />
              ) : null,
            )}
          </div>
        ) : null}

        <div className="mt-6 border-t pt-5">
          <Link
            href={adminPath(`/assessment/${assessmentId}`)}
            className="text-[14px] font-medium text-[#4E845F] hover:underline"
          >
            See all submissions for this assessment →
          </Link>
        </div>
      </Card>
    </div>
  );
}
