"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconCheck, IconMinus, IconPlus } from "./icons";

/** Stepper pil: − / jumlah / +. Tombol 44 px. */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 10,
  label = "Jumlah",
  className,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "rounded-pill border-line-strong inline-flex h-[52px] items-center border bg-white",
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Kurangi ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="hover:bg-bone inline-grid size-11 place-items-center rounded-full disabled:opacity-35"
      >
        <IconMinus size={16} />
      </button>
      <output
        aria-live="polite"
        className="min-w-8 text-center text-[15px] font-semibold tabular-nums"
      >
        {value}
      </output>
      <button
        type="button"
        aria-label={`Tambah ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="hover:bg-bone inline-grid size-11 place-items-center rounded-full disabled:opacity-35"
      >
        <IconPlus size={16} />
      </button>
    </div>
  );
}

interface CheckProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> {
  label: ReactNode;
  className?: string;
}

/** Checkbox: area tekan 44 px, kotak 22 px. */
export function Checkbox({ label, className, id: idProp, ...rest }: CheckProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <label
      htmlFor={id}
      className={cn("group flex min-h-11 cursor-pointer items-center gap-3 text-[14px]", className)}
    >
      <input id={id} type="checkbox" className="peer sr-only" {...rest} />
      <span className="border-line-strong peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-ink grid size-[22px] shrink-0 place-items-center rounded-[7px] border bg-white text-white transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-disabled:opacity-40">
        <IconCheck
          size={14}
          className="opacity-0 transition-opacity group-has-[:checked]:opacity-100"
        />
      </span>
      {label}
    </label>
  );
}

export function Radio({ label, className, id: idProp, ...rest }: CheckProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <label
      htmlFor={id}
      className={cn("group flex min-h-11 cursor-pointer items-center gap-3 text-[14px]", className)}
    >
      <input id={id} type="radio" className="peer sr-only" {...rest} />
      <span className="border-line-strong peer-checked:border-ink peer-focus-visible:outline-ink grid size-[22px] shrink-0 place-items-center rounded-full border bg-white transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-disabled:opacity-40">
        <span className="bg-ink size-2.5 scale-0 rounded-full transition-transform group-has-[:checked]:scale-100" />
      </span>
      {label}
    </label>
  );
}

/** Toggle (role=switch). */
export function Toggle({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn("flex min-h-11 items-center gap-3 text-[14px]", className)}
    >
      <span
        className={cn(
          "rounded-pill relative h-7 w-12 shrink-0 border transition-colors",
          checked ? "border-ink bg-ink" : "border-line-strong bg-white",
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] left-0 size-5 rounded-full transition-transform duration-[var(--dur-base)] ease-[var(--ease-pop)]",
            checked ? "translate-x-[23px] bg-white" : "bg-ink translate-x-[3px]",
          )}
        />
      </span>
      {label}
    </button>
  );
}
