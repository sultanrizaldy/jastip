import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "outline" | "accent" | "onDark";
export type ButtonSize = "lg" | "md" | "sm";

const base =
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-pill px-7 font-sans text-[11px] leading-none font-bold tracking-[0.14em] whitespace-nowrap uppercase select-none " +
  "transition-[transform,background-color,color,border-color,opacity] duration-[var(--dur-fast)] ease-[var(--ease-out)] " +
  "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink-soft border border-ink",
  outline: "bg-white text-ink border border-ink hover:bg-bone",
  accent: "bg-rasp text-white border border-rasp hover:bg-[#a8134f]",
  onDark: "bg-white text-ink border border-white hover:bg-bone on-dark",
};

const sizes: Record<ButtonSize, string> = { lg: "h-14", md: "h-[52px]", sm: "h-11 px-5" };

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth,
  className,
}: ButtonStyleProps = {}) {
  return cn(base, variants[variant], sizes[size], fullWidth && "w-full", className);
}

interface ButtonProps
  extends ButtonStyleProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  /** Menampilkan spinner dan `loadingLabel`; lebar tombol tidak berubah. */
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
}

export function Button({
  variant,
  size,
  fullWidth,
  className,
  loading,
  loadingLabel = "Sending…",
  icon,
  iconPosition = "start",
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {/* Label tetap di aliran supaya lebar tidak melompat saat loading. */}
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>
        {icon && iconPosition === "start" ? icon : null}
        {children}
        {icon && iconPosition === "end" ? icon : null}
      </span>
      {loading ? (
        <span className="absolute inset-0 inline-flex items-center justify-center gap-2">
          <span
            aria-hidden="true"
            className="size-3.5 animate-[spin_700ms_linear_infinite] rounded-full border-2 border-current border-t-transparent"
          />
          {loadingLabel}
        </span>
      ) : null}
    </button>
  );
}

interface ButtonLinkProps extends ButtonStyleProps {
  href: string;
  children: ReactNode;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  external?: boolean;
  "aria-label"?: string;
  onClick?: () => void;
}

/** Tautan yang tampil seperti tombol. Tautan luar dibuka di tab baru dengan rel aman. */
export function ButtonLink({
  href,
  children,
  icon,
  iconPosition = "start",
  external,
  variant,
  size,
  fullWidth,
  className,
  ...rest
}: ButtonLinkProps) {
  const cls = buttonClasses({ variant, size, fullWidth, className });
  const content = (
    <>
      {icon && iconPosition === "start" ? icon : null}
      {children}
      {icon && iconPosition === "end" ? icon : null}
    </>
  );
  if (external) {
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...rest}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {content}
    </Link>
  );
}

/** Tombol ikon: lingkaran 44 px. */
export function IconButton({
  label,
  children,
  variant = "outline",
  className,
  pressed,
  ...rest
}: {
  label: string;
  children: ReactNode;
  variant?: "outline" | "solid" | "ghost" | "white";
  className?: string;
  pressed?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "aria-label">) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        "inline-grid size-11 shrink-0 place-items-center rounded-full transition-[transform,background-color,color] duration-[var(--dur-fast)] ease-[var(--ease-out)] active:scale-95 disabled:opacity-40",
        variant === "outline" && "border-line-strong text-ink hover:bg-bone border bg-white",
        variant === "solid" && "bg-ink hover:bg-ink-soft text-white",
        variant === "white" &&
          "text-ink hover:bg-bone bg-white shadow-[0_2px_10px_rgba(21,16,19,.14)]",
        variant === "ghost" && "text-ink hover:bg-bone",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Tautan teks: label dengan garis bawah 1 px. */
export function TextLink({
  href,
  children,
  className,
  external,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
}) {
  const cls = cn(
    "inline-flex min-h-11 items-center text-[11px] font-bold tracking-[0.14em] uppercase underline underline-offset-[6px] decoration-1 hover:text-rasp",
    className,
  );
  return external ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
