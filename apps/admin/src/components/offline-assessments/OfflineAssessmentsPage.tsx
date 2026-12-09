"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ClipboardPlus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { adminPath } from "@ssu/config/portal-paths";
import {
  AlertBanner,
  Button,
  DataTable,
  DataTableSkeleton,
  GoBack,
  useAdminModal,
  usePageBreadcrumbs,
} from "@ssu/ui";
import {
  useOfflineAssessments,
  useSession,
  type OfflineAssessmentRow,
} from "@ssu/queries";
import { displayValue } from "@ssu/utils";
import { canRecordOfflineGrades } from "@/lib/admin-roles";
import { CreateOfflineAssessment } from "./CreateOfflineAssessment";
import { formatShortDate, offlineAssessmentHref } from "./format";

export function OfflineAssessmentsPage() {
  const router = useRouter();
  const { data: user } = useSession();
  const { openModal, closeModal } = useAdminModal();
  const { data, isLoading, isError } = useOfflineAssessments();
  const [search, setSearch] = useState("");
  const canRecord = canRecordOfflineGrades(user?.role);

  usePageBreadcrumbs([
    { label: "Students", href: adminPath("/students") },
    { label: "Offline assessments" },
  ]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const all = data ?? [];
    if (!term) return all;
    return all.filter(({ assessment }) =>
      [assessment.title, assessment.module, assessment.programTitle].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [data, search]);

  const columns = useMemo<ColumnDef<OfflineAssessmentRow, any>[]>(
    () => [
      {
        id: "assessment",
        header: "Assessment",
        cell: ({ row }) => (
          <div>
            <p className="font-medium">
              {displayValue(row.original.assessment.title)}
            </p>
            {row.original.assessment.module ? (
              <p className="text-sm text-[#6B7280]">
                {row.original.assessment.module}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "course",
        header: "Course",
        cell: ({ row }) => displayValue(row.original.assessment.programTitle),
      },
      {
        id: "date",
        header: "Assessment date",
        cell: ({ row }) =>
          displayValue(formatShortDate(row.original.assessment.dueDate)),
      },
      {
        id: "students",
        header: "Graded",
        cell: ({ row }) => row.original.gradedCount,
      },
      {
        id: "weight",
        header: "Weight",
        cell: ({ row }) => displayValue(row.original.assessment.weight),
      },
      {
        id: "actions",
        header: "",
        cell: () => (
          <span className="inline-flex items-center gap-1 text-[14px] font-medium text-[#4E845F]">
            View
            <ChevronRight className="h-4 w-4" />
          </span>
        ),
      },
    ],
    [],
  );

  const openCreate = () =>
    openModal(
      "Create offline assessment",
      <CreateOfflineAssessment onClose={closeModal} />,
    );

  return (
    <div className="space-y-4">
      <GoBack fallbackHref={adminPath("/students")} />
      <section className="flex flex-col gap-6 rounded-[18px] bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-[22px] font-semibold">Offline assessments</h2>
            <p className="mt-1 text-[14px] text-[#6B7280]">
              Assessments students did off the platform. Open one to see who was
              graded.
            </p>
          </div>
          {canRecord ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={openCreate}
              className="flex shrink-0 items-center gap-2 rounded-[30px] py-2 text-[var(--color-surface)]"
            >
              <ClipboardPlus size={18} />
              Create assessment
            </Button>
          ) : null}
        </div>

        {isLoading ? (
          <DataTableSkeleton
            rows={6}
            columns={5}
            className="border-0 bg-transparent p-0 shadow-none"
          />
        ) : isError ? (
          <AlertBanner variant="error">
            Couldn&apos;t load offline assessments. Refresh and try again.
          </AlertBanner>
        ) : (
          <DataTable
            columns={columns}
            data={rows}
            searchable
            searchValue={search}
            onSearchChange={setSearch}
            getRowId={(row) => row.assessment._id}
            onRowClick={(row) =>
              router.push(offlineAssessmentHref(row.assessment._id))
            }
            emptyMessage={
              search.trim()
                ? "No offline assessments match your search."
                : "No offline assessments yet. Use Create assessment to add one."
            }
          />
        )}
      </section>
    </div>
  );
}
