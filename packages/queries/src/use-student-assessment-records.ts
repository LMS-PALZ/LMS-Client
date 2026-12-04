import { useQuery } from "@tanstack/react-query";
import { getAssessmentById, getAssessmentsByProgram } from "@ssu/api";
import type { StaffAssignment, StaffAssignmentsubmitted } from "@ssu/types";

export const studentAssessmentRecordKeys = {
  all: ["student-assessment-records"] as const,
  byStudent: (programId: string, studentId: string) =>
    ["student-assessment-records", programId, studentId] as const,
};

export interface StudentAssessmentRecord {
  assessment: StaffAssignment;
  /** This student's submission or offline grade, if any. */
  submission: StaffAssignmentsubmitted | null;
}

/** Large enough to load every assessment in a cohort in one request. */
const PROGRAM_ASSESSMENT_LIMIT = 100;

function submissionStudentId(row: StaffAssignmentsubmitted): string {
  const raw = row.studentId as unknown;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    return String(obj._id ?? obj.id ?? "");
  }
  return "";
}

/**
 * Every assessment in the student's program, paired with that student's
 * submission or offline grade. Admin student-detail page only.
 *
 * There is no per-student endpoint, so this lists the program's assessments
 * and then reads each assessment's submissions.
 */
export function useStudentAssessmentRecords(
  programId: string | undefined,
  studentId: string,
) {
  const trimmedProgramId = programId?.trim() ?? "";

  return useQuery({
    queryKey: studentAssessmentRecordKeys.byStudent(
      trimmedProgramId,
      studentId,
    ),
    queryFn: async (): Promise<StudentAssessmentRecord[]> => {
      const listRes = await getAssessmentsByProgram(
        trimmedProgramId,
        1,
        PROGRAM_ASSESSMENT_LIMIT,
      );
      if (!listRes.ok) throw new Error(listRes.message);

      const assessments = (
        Array.isArray(listRes.data?.assessments) ? listRes.data.assessments : []
      ).filter((a: StaffAssignment) => {
        const status = String(a.status ?? "").toLowerCase();
        return status !== "draft" && !status.startsWith("archive");
      });

      return Promise.all(
        assessments.map(async (assessment: StaffAssignment) => {
          const detailRes = await getAssessmentById(assessment._id);
          const submissions: StaffAssignmentsubmitted[] =
            detailRes.ok && Array.isArray(detailRes.data?.studentsSubmits)
              ? detailRes.data.studentsSubmits
              : [];
          const submission =
            submissions.find((s) => submissionStudentId(s) === studentId) ??
            null;
          return { assessment, submission };
        }),
      );
    },
    enabled: Boolean(trimmedProgramId && studentId),
  });
}
