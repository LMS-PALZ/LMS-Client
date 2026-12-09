"use client";

import { useMemo } from "react";
import { useAdminPrograms } from "@ssu/queries";

function normalize(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

/**
 * Finds a student's course in the programs list. GET /admins/students/{id}
 * may return only the course title and cohort, and creating an assessment
 * needs the course slug.
 */
export function useStudentProgram(input: {
  programId?: string;
  programTitle?: string;
  cohortName?: string;
}) {
  const { programId: programIdProp, programTitle, cohortName } = input;
  const needsLookup = Boolean(programIdProp) || Boolean(programTitle?.trim());
  const { data, isLoading } = useAdminPrograms(
    { page: 1, limit: 100 },
    { enabled: needsLookup },
  );

  const program = useMemo(() => {
    const items = data?.items ?? [];
    if (programIdProp) {
      return items.find((p) => p.id === programIdProp) ?? null;
    }
    const title = normalize(programTitle);
    if (!title) return null;
    const matches = items.filter((p) => normalize(p.title) === title);
    const cohort = normalize(cohortName);
    const byCohort = cohort
      ? matches.find((p) => normalize(p.cohortName) === cohort)
      : undefined;
    return byCohort ?? matches[0] ?? null;
  }, [programIdProp, programTitle, cohortName, data?.items]);

  return {
    programId: programIdProp || program?.id || "",
    programSlug: program?.slug ?? "",
    programTitle: program?.title || programTitle || "",
    isLoading: needsLookup && isLoading,
    hasCourse: needsLookup,
  };
}
