"use client";

import { useState, type ReactNode } from "react";
import { Button, Input, AlertBanner, Spinner } from "@ssu/ui";
import {
  getErrorMessage,
  mutationToast,
  useRecordOfflineGradeMutation,
} from "@ssu/queries";
import { EvidenceInput } from "./EvidenceInput";

/** Limits from POST /staff/assessments/offline/{assessmentId}/{studentId}. */
const FEEDBACK_MAX = 160;
const INTERNAL_NOTE_MAX = 1000;

interface Props {
  assessmentId: string;
  assessmentTitle: string;
  studentId: string;
  studentName: string;
  weight: number;
  onClose: () => void;
  /** Optional student search field shown at the top; submit waits for a studentId. */
  studentField?: ReactNode;
}

export function OfflineGradeForm({
  assessmentId,
  assessmentTitle,
  studentId,
  studentName,
  weight,
  onClose,
  studentField,
}: Props) {
  const mutation = useRecordOfflineGradeMutation();
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [evidence, setEvidence] = useState<File | null>(null);
  const [evidenceError, setEvidenceError] = useState("");

  const numericScore = Number(score);
  const scoreInvalid =
    score === "" ||
    !Number.isFinite(numericScore) ||
    numericScore < 0 ||
    (weight > 0 && numericScore > weight);

  const canSubmit = Boolean(studentId) && !scoreInvalid && !mutation.isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      await mutation.mutateAsync({
        assessmentId,
        studentId,
        score: numericScore,
        feedback: feedback || undefined,
        internalNote: internalNote || undefined,
        evidence,
      });
      mutationToast.success("Offline score recorded.");
      onClose();
    } catch (error) {
      mutationToast.error(
        getErrorMessage(error, "Failed to record offline score."),
      );
    }
  };

  return (
    <div className="space-y-6">
      {mutation.isError && (
        <AlertBanner variant="error">
          {(mutation.error as Error)?.message}
        </AlertBanner>
      )}

      <div>
        <p className="text-[16px] font-semibold text-[#1D1D1D]">
          {assessmentTitle}
        </p>
        <p className="text-[13px] text-[#6B7280]">
          {studentId
            ? `Score for ${studentName}. This counts toward the student's cumulative score.`
            : "Pick a student to record their score. It counts toward their cumulative score."}
        </p>
      </div>

      {studentField}

      <div>
        <label className="mb-2 block text-[14px] font-semibold text-[#1D1D1D]">
          Score
        </label>
        <div className="flex items-center gap-3">
          <Input
            type="number"
            min="0"
            max={weight || undefined}
            placeholder="0"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className="w-[100px] text-center"
          />
          {weight > 0 ? (
            <span className="text-[18px] font-medium text-[#1D1D1D]">
              / {weight}
            </span>
          ) : null}
        </div>
        {weight > 0 && numericScore > weight ? (
          <p className="mt-1 text-[12px] text-red-500">
            Score cannot exceed {weight}
          </p>
        ) : null}
      </div>

      <div>
        <label className="mb-2 block text-[14px] font-semibold text-[#1D1D1D]">
          Feedback for the student{" "}
          <span className="font-normal text-[#6B7280]">(optional)</span>
        </label>
        <textarea
          rows={3}
          maxLength={FEEDBACK_MAX}
          placeholder="The student will see this."
          className="w-full resize-none rounded-[12px] border border-[#D7DFEC] p-3 text-[14px] outline-none focus:border-[#4E845F]"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
        <p className="mt-1 text-right text-[12px] text-[#9CA3AF]">
          {feedback.length}/{FEEDBACK_MAX}
        </p>
      </div>

      <div>
        <label className="mb-2 block text-[14px] font-semibold text-[#1D1D1D]">
          Internal note{" "}
          <span className="font-normal text-[#6B7280]">
            (optional, staff only)
          </span>
        </label>
        <textarea
          rows={3}
          maxLength={INTERNAL_NOTE_MAX}
          placeholder="Where and how the work was assessed."
          className="w-full resize-none rounded-[12px] border border-[#D7DFEC] p-3 text-[14px] outline-none focus:border-[#4E845F]"
          value={internalNote}
          onChange={(e) => setInternalNote(e.target.value)}
        />
      </div>

      <div>
        <label className="mb-2 block text-[14px] font-semibold text-[#1D1D1D]">
          Evidence{" "}
          <span className="font-normal text-[#6B7280]">
            (optional, staff only)
          </span>
        </label>
        <EvidenceInput
          value={evidence}
          onChange={setEvidence}
          error={evidenceError}
          onError={setEvidenceError}
        />
      </div>

      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={onClose}
          className="rounded-[30px]"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="rounded-[30px] text-[var(--color-surface)]"
        >
          {mutation.isPending ? (
            <Spinner className="h-5 w-5 animate-spin" />
          ) : (
            "Save score"
          )}
        </Button>
      </div>
    </div>
  );
}
