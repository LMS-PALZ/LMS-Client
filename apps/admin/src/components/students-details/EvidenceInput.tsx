"use client";

import { useRef } from "react";
import { Paperclip, X } from "lucide-react";

/** Limits from POST /staff/assessments/offline/{assessmentId}/{studentId}. */
export const EVIDENCE_MAX_MB = 10;
const EVIDENCE_ACCEPT =
  ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";

function formatSize(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${mb.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface Props {
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  onError: (message: string) => void;
}

/** Field-style file picker: click to choose, shows the file, X removes it. */
export function EvidenceInput({ value, onChange, error, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (file: File | null) => {
    onError("");
    if (file && file.size > EVIDENCE_MAX_MB * 1024 * 1024) {
      onError(`Evidence must be ${EVIDENCE_MAX_MB} MB or smaller.`);
      onChange(null);
    } else {
      onChange(file);
    }
    // Reset so choosing the same file again still fires onChange.
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={EVIDENCE_ACCEPT}
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0] ?? null)}
      />
      <div
        className={`flex h-12 items-center gap-3 rounded-[12px] border px-3 text-[14px] ${
          error ? "border-red-400" : "border-[#D7DFEC]"
        }`}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
        >
          <Paperclip className="h-4 w-4 shrink-0 text-[#6B7280]" />
          {value ? (
            <span className="truncate text-[#1D1D1D]">
              {value.name}{" "}
              <span className="text-[#9CA3AF]">({formatSize(value.size)})</span>
            </span>
          ) : (
            <span className="text-[#9CA3AF]">Choose a file</span>
          )}
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => pick(null)}
            aria-label="Remove file"
            className="cursor-pointer rounded-full p-1 text-[#6B7280] hover:bg-[#F1F5F9] hover:text-[#1D1D1D]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-[12px] text-[#9CA3AF]">
        PDF, DOC, DOCX, JPEG, PNG or WEBP, up to {EVIDENCE_MAX_MB} MB.
      </p>
      {error ? <p className="mt-1 text-[12px] text-red-500">{error}</p> : null}
    </div>
  );
}
