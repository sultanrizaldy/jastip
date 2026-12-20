import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Stiker diskon (DESIGN 3.4): lingkaran butter, teks melingkar yang berputar 14 dtk, angka besar di tengah.
 * Hanya dipakai untuk angka yang benar-benar ada di data (mis. diskon terbesar yang tayang).
 */
export function Sticker({
  value,
  ringText = "UP TO OFF •",
  size = 120,
  className,
  label,
}: {
  value: string;
  ringText?: string;
  size?: number;
  className?: string;
  /** Teks untuk pembaca layar. */
  label?: string;
}) {
  const id = useId();
  // Teks melingkar harus pas satu putaran (lingkar ~283 unit), apa pun panjang teks dari admin.
  const repeats = Math.max(1, Math.round(30 / (ringText.length + 1)));
  const text = `${ringText} `.repeat(repeats).trimEnd();
  return (
    <div
      className={cn("sticker relative inline-grid place-items-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${value}`}
    >
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0"
      >
        <circle cx="60" cy="60" r="58" fill="var(--color-butter)" />
        <g className="sticker-spin">
          <defs>
            <path id={id} d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1 -90 0" />
          </defs>
          <text
            fontFamily="var(--font-sans)"
            fontWeight="800"
            fontSize="9.5"
            letterSpacing="2.2"
            fill="var(--color-ink)"
          >
            <textPath href={`#${id}`} textLength="280" lengthAdjust="spacing">
              {text}
            </textPath>
          </text>
        </g>
      </svg>
      <span
        className="font-display relative text-[34px] leading-none font-semibold"
        style={{ fontSize: size * 0.3 }}
        aria-hidden="true"
      >
        {value}
      </span>
    </div>
  );
}
