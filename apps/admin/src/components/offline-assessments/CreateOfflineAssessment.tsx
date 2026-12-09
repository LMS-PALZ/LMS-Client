"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertBanner, Button, CustomSelect, Input, Spinner } from "@ssu/ui";
import {
  getErrorMessage,
  mutationToast,
  useAdminPrograms,
  useClassroomModules,
  useCreateOfflineAssessmentMutation,
} from "@ssu/queries";
import { offlineAssessmentHref } from "./format";

/** Limits from the create endpoint. */
const TITLE_MAX = 160;
const INSTRUCTIONS_MAX = 3000;

const labelClass = "mb-2 block text-[14px] font-semibold text-[#1D1D1D]";

function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** YYYY-MM-DD → DD/MM/YYYY, the format the create endpoint expects. */
function toApiDate(iso: string) {
  return iso ? iso.split("-").reverse().join("/") : undefined;
}

/**
 * Creates an offline assessment in a course (the create endpoint requires the
 * course). Students are graded on it from the assessment's page, which opens
 * once it's created.
 */
export function CreateOfflineAssessment({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const mutation = useCreateOfflineAssessmentMutation();

  const { data: programsData, isLoading: programsLoading } = useAdminPrograms({
    page: 1,
    limit: 100,
  });
  const courses = useMemo(
    () =>
      (programsData?.items ?? [])
        .filter((p) => String(p.status).toLowerCase() === "published")
        .map((p) => ({
          id: p.id,
          slug: p.slug,
          label: p.cohortName ? `${p.title} (${p.cohortName})` : p.title,
        })),
    [programsData?.items],
  );

  const [courseLabel, setCourseLabel] = useState("");
  const course = courses.find((c) => c.label === courseLabel) ?? null;

  // The create endpoint rejects a missing module (confirmed against the
  // live API), though the docs mark it optional.
  const { data: modulesData, isLoading: modulesLoading } = useClassroomModules(
    course?.id ?? "",
  );
  const moduleOptions: string[] =
    modulesData?.modules
      ?.map((m: { title?: string }) => m.title ?? "")
      .filter(Boolean) ?? [];

  const [title, setTitle] = useState("");
  const [module, setModule] = useState("");
  const [date, setDate] = useState(todayIso());
  const [weight, setWeight] = useState("100");
  const [instructions, setInstructions] = useState("");

  // A module from one course doesn't carry over to another.
  const selectedModule = moduleOptions.includes(module) ? module : "";
  const numericWeight = Number(weight);
  const weightInvalid =
    weight === "" || !Number.isFinite(numericWeight) || numericWeight <= 0;
  const canSubmit =
    Boolean(course) &&
    title.trim() !== "" &&
    selectedModule !== "" &&
    !weightInvalid &&
    !mutation.isPending;

  const handleSubmit = async () => {
    if (!canSubmit || !course) return;
    try {
      const { assessmentId } = await mutation.mutateAsync({
        programSlug: course.slug,
        title: title.trim(),
        module: selectedModule,
        instructions: instructions.trim() || undefined,
        dueDate: toApiDate(date),
        weight: numericWeight,
      });
      mutationToast.success("Offline assessment created. Grade students here.");
      onClose();
      if (assessmentId) router.push(offlineAssessmentHref(assessmentId));
    } catch (error) {
      mutationToast.error(
        getErrorMessage(error, "Failed to create offline assessment."),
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
        <label className={labelClass}>Course</label>
        <CustomSelect
          placeholder={programsLoading ? "Loading courses…" : "Select a course"}
          options={
            courses.length ? courses.map((c) => c.label) : ["No courses"]
          }
          value={course ? courseLabel : ""}
          onChange={(value: string) => setCourseLabel(value)}
        />
      </div>

      <div>
        <label className={labelClass}>Assessment title</label>
        <Input
          maxLength={TITLE_MAX}
          placeholder="e.g. In-class presentation"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div>
        <label className={labelClass}>Module</label>
        <CustomSelect
          placeholder={
            !course
              ? "Pick a course first"
              : modulesLoading
                ? "Loading modules…"
                : "Select a module"
          }
          options={moduleOptions.length ? moduleOptions : ["No modules"]}
          value={selectedModule}
          onChange={(value: string) =>
            setModule(moduleOptions.includes(value) ? value : "")
          }
        />
        {course && !modulesLoading && moduleOptions.length === 0 ? (
          <p className="mt-1 text-[12px] text-red-500">
            This course has no modules yet. Add one to the course first.
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Assessment date</label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label className={labelClass}>Weight</label>
          <Input
            type="number"
            min="1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="text-center"
          />
          {weightInvalid ? (
            <p className="mt-1 text-[12px] text-red-500">
              Weight must be more than 0.
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className={labelClass}>
          Instructions{" "}
          <span className="font-normal text-[#6B7280]">(optional)</span>
        </label>
        <textarea
          rows={3}
          maxLength={INSTRUCTIONS_MAX}
          className="w-full resize-none rounded-[12px] border border-[#D7DFEC] p-3 text-[14px] outline-none focus:border-[#4E845F]"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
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
            "Create assessment"
          )}
        </Button>
      </div>
    </div>
  );
}
