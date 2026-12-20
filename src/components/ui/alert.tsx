import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconCheck, IconInfo, IconWarn } from "./icons";

export type AlertTone = "info" | "warn" | "error" | "success";

const tones: Record<AlertTone, { box: string; icon: ReactNode; role: "status" | "alert" }> = {
  info: { box: "bg-lav text-ink", icon: <IconInfo size={22} />, role: "status" },
  warn: { box: "bg-butter text-ink", icon: <IconWarn size={22} />, role: "alert" },
  error: {
    box: "bg-rasp-tint text-ink border border-rasp",
    icon: <IconWarn size={22} className="text-rasp" />,
    role: "alert",
  },
  success: {
    box: "bg-bone text-ink border border-line-strong",
    icon: <IconCheck size={22} />,
    role: "status",
  },
};

/** Alert: ikon + judul + isi + aksi opsional. Radius 22. */
export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <div
      role={t.role}
      className={cn("flex items-start gap-3 rounded-md p-4 md:p-5", t.box, className)}
    >
      <span className="mt-0.5 shrink-0">{t.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug font-semibold">{title}</p>
        {children ? (
          <div className="text-ink-soft mt-1 text-[14px] leading-relaxed">{children}</div>
        ) : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
