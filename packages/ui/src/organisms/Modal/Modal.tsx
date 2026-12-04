"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@ssu/utils";
import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * True when the body's content is taller than the space it has. Scrolling is
 * switched on only then, because a scroll container clips inline dropdowns
 * (e.g. CustomSelect) that short modals rely on overflowing.
 */
function useOverflowing(open: boolean) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const observer = useRef<ResizeObserver | null>(null);

  const ref = useCallback((el: HTMLDivElement | null) => setNode(el), []);

  useEffect(() => {
    if (!open || !node || typeof ResizeObserver === "undefined") return;
    const content = node.firstElementChild;
    const check = () => {
      // Compare against the space the body gets, not its (clamped) height.
      setOverflowing(node.scrollHeight > node.clientHeight + 1);
    };
    observer.current = new ResizeObserver(check);
    observer.current.observe(node);
    if (content) observer.current.observe(content);
    window.addEventListener("resize", check);
    check();
    return () => {
      observer.current?.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [open, node]);

  return { ref, overflowing };
}

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose?: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Modal({
  open,
  onOpenChange,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: ModalProps) {
  const body = useOverflowing(open);

  const handleClose = () => {
    onOpenChange(false);
    onClose?.(); // ← call onClose if provided
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          className={cn(
            // Cap at the viewport; the body scrolls so tall forms stay reachable.
            "fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white p-6 shadow-modal focus:outline-none",
            className,
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-h3 text-neutral-900">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="text-small text-neutral-500 mt-1">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              onClick={handleClose}
              className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div
            ref={body.ref}
            className={cn(
              "-mx-6 mt-4 min-h-0 flex-1 px-6",
              body.overflowing && "overflow-y-auto pb-1",
            )}
          >
            <div>{children}</div>
          </div>
          {footer && (
            <div className="mt-6 flex shrink-0 justify-end gap-2">{footer}</div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
