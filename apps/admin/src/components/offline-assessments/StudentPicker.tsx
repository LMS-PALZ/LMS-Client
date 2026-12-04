"use client";

import { useEffect, useState } from "react";
import { SearchInput, Spinner } from "@ssu/ui";
import { useStudentList } from "@ssu/queries";
import type { Student } from "@ssu/types";
import { cn } from "@ssu/utils";

const RESULT_LIMIT = 8;
const DEBOUNCE_MS = 300;

export interface PickedStudent {
  id: string;
  name: string;
  programTitle: string;
}

interface Props {
  /** Shown under the label. */
  hint?: string;
  /** Limit results to one course (by title, plus id where supported). */
  programTitle?: string;
  programId?: string;
  /** Reason a student can't be picked, or "" when they can. */
  disabledReason?: (studentId: string) => string;
  onSelect: (student: PickedStudent) => void;
}

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

function fullName(s: Student) {
  return `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "Unnamed student";
}

export function StudentPicker({
  hint,
  programTitle = "",
  programId = "",
  disabledReason,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), DEBOUNCE_MS);

  const { data, isFetching, isError } = useStudentList(
    1,
    RESULT_LIMIT,
    search,
    "",
    "",
    programTitle,
    { programId, enabled: search.length >= 2 },
  );
  const students = (data?.items ?? []) as Student[];

  return (
    <div className="space-y-3">
      <label className="block text-[14px] font-semibold text-[#1D1D1D]">
        Student
      </label>
      {hint ? <p className="-mt-1 text-[13px] text-[#6B7280]">{hint}</p> : null}
      <SearchInput
        placeholder="Enter or search a student's name"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery("")}
      />

      {search.length < 2 ? (
        <p className="text-[13px] text-[#6B7280]">
          Type at least 2 letters to search.
        </p>
      ) : isFetching && !data ? (
        <div className="flex justify-center p-4">
          <Spinner className="h-5 w-5 animate-spin" />
        </div>
      ) : isError ? (
        <p className="text-[13px] text-red-500">
          Couldn&apos;t search students. Try again.
        </p>
      ) : students.length === 0 ? (
        <p className="text-[13px] text-[#6B7280]">
          No students match &ldquo;{search}&rdquo;
          {programTitle ? ` in ${programTitle}` : ""}.
        </p>
      ) : (
        <ul className="max-h-[240px] divide-y overflow-y-auto rounded-[12px] border border-[#E6EBF0]">
          {students.map((s) => {
            const reason = disabledReason?.(s.id) ?? "";
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={Boolean(reason)}
                  onClick={() =>
                    onSelect({
                      id: s.id,
                      name: fullName(s),
                      programTitle: s.programTitle ?? "",
                    })
                  }
                  className={cn(
                    "flex w-full flex-col items-start px-4 py-3 text-left",
                    reason
                      ? "cursor-not-allowed opacity-60"
                      : "hover:bg-[#F5F8F6]",
                  )}
                >
                  <span className="text-[14px] font-medium text-[#1D1D1D]">
                    {fullName(s)}
                  </span>
                  <span className="text-[12px] text-[#6B7280]">
                    {reason || s.programTitle || "No course"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function PickedStudentChip({
  student,
  onChange,
}: {
  student: PickedStudent;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-[12px] border border-[#E6EBF0] bg-[#FAFAFA] px-4 py-3">
      <div>
        <p className="text-[14px] font-semibold text-[#1D1D1D]">
          {student.name}
        </p>
        {student.programTitle ? (
          <p className="text-[12px] text-[#6B7280]">{student.programTitle}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onChange}
        className="text-[14px] font-medium text-[#4E845F] hover:opacity-80"
      >
        Change
      </button>
    </div>
  );
}

/** Search-and-pick field; shows the chosen student with a Change link. */
export function StudentField({
  value,
  onChange,
  ...pickerProps
}: Omit<Props, "onSelect"> & {
  value: PickedStudent | null;
  onChange: (student: PickedStudent | null) => void;
}) {
  if (!value) return <StudentPicker {...pickerProps} onSelect={onChange} />;
  return (
    <div className="space-y-3">
      <label className="block text-[14px] font-semibold text-[#1D1D1D]">
        Student
      </label>
      <PickedStudentChip student={value} onChange={() => onChange(null)} />
    </div>
  );
}
