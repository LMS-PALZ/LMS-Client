"use client";

import { useState } from "react";
import { OfflineGradeForm } from "@/components/students-details/OfflineGradeForm";
import { StudentField, type PickedStudent } from "./StudentPicker";

interface Props {
  assessmentId: string;
  assessmentTitle: string;
  weight: number;
  programId?: string;
  programTitle?: string;
  /** Students who already have a submission or grade on this assessment. */
  gradedStudentIds: Set<string>;
  onClose: () => void;
}

/**
 * One assessment's page: record a score for a student in its course who has
 * none yet. Regrading happens on the student's own assessment page.
 */
export function GradeStudentOnAssessment({
  assessmentId,
  assessmentTitle,
  weight,
  programId,
  programTitle,
  gradedStudentIds,
  onClose,
}: Props) {
  const [student, setStudent] = useState<PickedStudent | null>(null);

  return (
    <OfflineGradeForm
      assessmentId={assessmentId}
      assessmentTitle={assessmentTitle}
      studentId={student?.id ?? ""}
      studentName={student?.name ?? ""}
      weight={weight}
      onClose={onClose}
      studentField={
        <StudentField
          value={student}
          onChange={setStudent}
          programId={programId}
          programTitle={programTitle}
          disabledReason={(id) =>
            gradedStudentIds.has(id)
              ? "Already has a score. Regrade from their student page."
              : ""
          }
        />
      }
    />
  );
}
