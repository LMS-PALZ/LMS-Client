import { useMutation, useQueryClient } from "@tanstack/react-query";
import { recordOfflineAssessmentGrade } from "@ssu/api";
import { studentProgressKeys } from "./use-student-progress";
import { studentAssessmentRecordKeys } from "./use-student-assessment-records";
import { offlineAssessmentKeys } from "./use-offline-assessments";

export function useRecordOfflineGradeMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      assessmentId: string;
      studentId: string;
      score: number;
      feedback?: string;
      internalNote?: string;
      evidence?: File | null;
    }) => {
      const res = await recordOfflineAssessmentGrade(
        input.assessmentId,
        input.studentId,
        {
          score: input.score,
          feedback: input.feedback,
          internalNote: input.internalNote,
          evidence: input.evidence,
        },
      );

      if (!res.ok) throw new Error(res.message);
      return res.data;
    },
    onSuccess: (_data, input) => {
      void qc.invalidateQueries({
        queryKey: ["assessment", input.assessmentId],
      });
      void qc.invalidateQueries({ queryKey: ["student", input.studentId] });
      void qc.invalidateQueries({ queryKey: studentAssessmentRecordKeys.all });
      void qc.invalidateQueries({ queryKey: offlineAssessmentKeys.all });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void qc.invalidateQueries({ queryKey: studentProgressKeys.all });
      void qc.invalidateQueries({ queryKey: ["student-overall-progress"] });
    },
  });
}
