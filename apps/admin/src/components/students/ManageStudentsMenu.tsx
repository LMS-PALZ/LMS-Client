"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@ssu/ui";
import { ChevronDown, ClipboardList, Settings, UserPlus } from "lucide-react";

interface Props {
  onRegister: () => void;
  /** Omit to hide the offline assessments item. */
  onOfflineAssessments?: () => void;
}

export function ManageStudentsMenu({
  onRegister,
  onOfflineAssessments,
}: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  const itemClass =
    "flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] font-medium text-[#1D1D1D] hover:bg-[#F5F8F6]";

  return (
    <div ref={ref} className="relative">
      <Button
        type="button"
        variant="primary"
        size="lg"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-[30px] py-2 text-[var(--color-surface)]"
      >
        <Settings size={18} />
        Manage Students
        <ChevronDown
          size={16}
          className={
            open ? "rotate-180 transition-transform" : "transition-transform"
          }
        />
      </Button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-[260px] overflow-hidden rounded-[12px] border border-[#E6EBF0] bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() => choose(onRegister)}
          >
            <UserPlus size={18} className="text-[#4E845F]" />
            Register a student
          </button>
          {onOfflineAssessments ? (
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              onClick={() => choose(onOfflineAssessments)}
            >
              <ClipboardList size={18} className="text-[#4E845F]" />
              Record offline assessment
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
