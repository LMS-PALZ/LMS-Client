"use client";

import { useAssessmentById, useSession } from "@ssu/queries";
import {
  StaffAssessmentDetails,
  useAdminModal,
  GradeSubmissionForm,
  GoBack,
  usePageBreadcrumbs,
} from "@ssu/ui";
import { canCreateAssessments, canGradeAssessments } from "@/lib/admin-roles";
import { adminPath } from "@ssu/config/portal-paths";
import { isSubmissionGraded, readSubmissionEvidence } from "@ssu/utils";

interface Props {
  assessmentId: string;
}

export function AssessmentClient({ assessmentId }: Props) {
  const { data } = useAssessmentById(assessmentId);
  const { data: user } = useSession();
  const { openModal, closeModal } = useAdminModal();
  const canGrade = canGradeAssessments(user?.role);
  // Publish/unpublish stays with tutors and super admins.
  const canManageAssessment = canCreateAssessments(user?.role);

  usePageBreadcrumbs([
    { label: "Assessment", href: adminPath("/assessment") },
    {
      label: data?.assessment?.title?.trim() || "Details",
    },
  ]);

  const handleViewSubmission = (submission: any) => {
    // The spec types studentId as a string; the API usually populates it.
    const student =
      submission.studentId && typeof submission.studentId === "object"
        ? submission.studentId
        : null;
    const studentId = String(
      student?._id ?? student?.id ?? submission.studentId ?? "",
    );
    const studentName =
      [
        student?.first_name ?? student?.firstName,
        student?.last_name ?? student?.lastName,
      ]
        .filter(Boolean)
        .join(" ") || "Student";

    openModal(
      canGrade
        ? isSubmissionGraded(submission)
          ? "Regrade Submission"
          : "Grade Submission"
        : "View Submission",
      <GradeSubmissionForm
        assessmentId={assessmentId}
        submissionId={submission._id}
        studentId={studentId}
        studentName={studentName}
        submittedAt={submission.submittedAt}
        status={submission.status}
        score={submission.score}
        feedback={submission.feedback}
        comment={submission.comment}
        weight={data?.assessment?.weight ?? 0}
        file={submission.file}
        submissionLink={submission.submissionLink}
        submissionSource={submission.submissionSource}
        internalNote={submission.internalNote}
        evidence={readSubmissionEvidence(submission)}
        gradedAt={submission.gradedAt}
        gradedBy={submission.gradedBy}
        onClose={closeModal}
        canGrade={canGrade}
      />,
    );
  };

  return (
    <div className="space-y-4">
      <GoBack fallbackHref={adminPath("/assessment")} />
      <StaffAssessmentDetails
        data={data}
        onViewSubmission={handleViewSubmission}
        canGrade={canGrade}
        canManageAssessment={canManageAssessment}
      />
    </div>
  );
}
