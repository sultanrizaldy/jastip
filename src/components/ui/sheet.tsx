"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconClose } from "./icons";

export type SheetSide = "right" | "bottom";

/**
 * Panel geser (drawer Titipan, filter). Di mobile naik dari bawah, di desktop masuk dari kanan.
 * Fokus terkunci dan dikembalikan oleh Radix; Esc dan scrim menutup.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  side = "right",
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: SheetSide;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-in bg-ink/50 fixed inset-0 z-50 data-[state=closed]:animate-[fade-out_240ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[fade-in_240ms_var(--ease-in-out)]" />
        <Dialog.Content
          aria-describedby={description ? undefined : undefined}
          className={cn(
            "panel-in shadow-float fixed z-50 flex flex-col bg-white outline-none",
            side === "right"
              ? "inset-y-0 right-0 w-full max-w-[480px] rounded-l-xl data-[state=closed]:animate-[sheet-out-right_240ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[sheet-in-right_360ms_var(--ease-out)] max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:max-h-[92dvh] max-md:max-w-none max-md:rounded-t-xl max-md:rounded-l-none max-md:data-[state=closed]:animate-[sheet-out-bottom_240ms_var(--ease-in-out)_forwards] max-md:data-[state=open]:animate-[sheet-in-bottom_360ms_var(--ease-out)]"
              : "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-xl data-[state=closed]:animate-[sheet-out-bottom_240ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[sheet-in-bottom_360ms_var(--ease-out)]",
            className,
          )}
        >
          <div className="border-line flex items-center justify-between gap-4 border-b px-5 py-4 md:px-7">
            <Dialog.Title className="font-display text-[28px] leading-none font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Close
              className="border-line-strong hover:bg-bone inline-grid size-11 place-items-center rounded-full border"
              aria-label="Tutup"
            >
              <IconClose size={18} />
            </Dialog.Close>
          </div>
          {description ? (
            <Dialog.Description className="text-muted px-5 pt-3 text-[14px] md:px-7">
              {description}
            </Dialog.Description>
          ) : null}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7">{children}</div>
          {footer ? (
            <div className="border-line border-t bg-white px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-7">
              {footer}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Dialog konfirmasi tengah layar (radius 28, scrim ink 50%). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  cancelLabel = "Cancel",
  confirmLabel,
  onConfirm,
  confirmClassName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  cancelLabel?: string;
  confirmLabel: string;
  onConfirm: () => void;
  confirmClassName?: string;
}) {
  const btn =
    "inline-flex h-11 items-center justify-center rounded-pill border px-6 text-[11px] font-bold tracking-[0.14em] uppercase";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-in bg-ink/50 fixed inset-0 z-50 data-[state=closed]:animate-[fade-out_240ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[fade-in_240ms_var(--ease-in-out)]" />
        <Dialog.Content className="shadow-float fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 outline-none data-[state=closed]:animate-[dialog-out_200ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[dialog-in_240ms_var(--ease-out)]">
          <Dialog.Title className="font-display text-[28px] leading-tight font-semibold">
            {title}
          </Dialog.Title>
          <Dialog.Description className="text-ink-soft mt-2 text-[14px] leading-relaxed">
            {description}
          </Dialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close className={cn(btn, "border-ink hover:bg-bone bg-white")}>
              {cancelLabel}
            </Dialog.Close>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              className={cn(
                btn,
                "border-ink bg-ink hover:bg-ink-soft text-white",
                confirmClassName,
              )}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
