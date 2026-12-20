import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { IconChevronDown } from "./icons";

interface FieldShellProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Teks kecil di sisi kanan label, mis. "Belum ada data ukuran". */
  aside?: ReactNode;
  className?: string;
}

const control =
  "w-full rounded-sm border bg-white px-4 text-[15px] text-ink placeholder:text-muted/70 transition-colors duration-[var(--dur-fast)] " +
  "border-line-strong focus-visible:border-ink disabled:bg-bone disabled:opacity-60 aria-[invalid=true]:border-rasp";

function Shell({
  id,
  label,
  hint,
  error,
  aside,
  className,
  children,
}: FieldShellProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[11px] font-bold tracking-[0.14em] uppercase">
          {label}
        </label>
        {aside ? <span className="text-muted text-[12px]">{aside}</span> : null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-rasp text-[12px] font-semibold">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted text-[12px]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: ReactNode) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  label,
  hint,
  error,
  aside,
  className,
  id: idProp,
  ...rest
}: FieldShellProps & Omit<InputHTMLAttributes<HTMLInputElement>, "className">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <input
        id={id}
        className={cn(control, "h-[52px]")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        {...rest}
      />
    </Shell>
  );
}

export function TextArea({
  label,
  hint,
  error,
  aside,
  className,
  id: idProp,
  ...rest
}: FieldShellProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <textarea
        id={id}
        className={cn(control, "min-h-28 py-3")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        {...rest}
      />
    </Shell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  aside,
  className,
  id: idProp,
  children,
  ...rest
}: FieldShellProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <div className="relative">
        <select
          id={id}
          className={cn(control, "h-[52px] appearance-none pr-11")}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          {...rest}
        >
          {children}
        </select>
        <IconChevronDown
          size={20}
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        />
      </div>
    </Shell>
  );
}

/** Kolom pencarian berbentuk pil. */
export function PillInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "rounded-pill border-line-strong placeholder:text-muted/70 focus-visible:border-ink h-[52px] w-full border bg-white px-5 text-[15px]",
        className,
      )}
      {...rest}
    />
  );
}
