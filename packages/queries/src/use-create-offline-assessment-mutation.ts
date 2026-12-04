import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createAssessment } from "@ssu/api";
import {
  OFFLINE_ASSESSMENT_MARKER_LINK,
  offlineAssessmentKeys,
} from "./use-offline-assessments";

function readCreatedId(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const row = data as Record<string, unknown>;
  const nested =
    row.assessment && typeof row.assessment === "object"
      ? (row.assessment as Record<string, unknown>)
      : null;
  return String(row._id ?? row.id ?? nested?._id ?? nested?.id ?? "").trim();
}

/**
 * Creates a published offline assessment in a course. Students are graded
 * on it afterwards, from the assessment's page.
 */
export function useCreateOfflineAssessmentMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      /** Course slug; required by the create endpoint. */
      programSlug: string;
      title: string;
      /** The server rejects a missing module, though the docs mark it optional. */
      module: string;
      instructions?: string;
      /** DD/MM/YYYY */
      dueDate?: string;
      weight: number;
    }) => {
      const created = await createAssessment({
        program: input.programSlug,
        title: input.title,
        module: input.module,
        instructions: input.instructions,
        dueDate: input.dueDate,
        weight: input.weight,
        submissionType: "url",
        submissionLink: OFFLINE_ASSESSMENT_MARKER_LINK,
        isDraft: false,
      });
      if (!created.ok) throw new Error(created.message);
      return { assessmentId: readCreatedId(created.data) };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["assessments"] });
      void qc.invalidateQueries({ queryKey: offlineAssessmentKeys.all });
    },
  });
}
