import { cn } from "@/lib/cn";

/** Wordmark: Hanken Grotesk 800 dengan jarak huruf lebar. Satu-satunya "logo" brand. */
export function Wordmark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "font-sans font-extrabold tracking-[0.16em] whitespace-nowrap uppercase",
        size === "sm" && "text-[13px]",
        size === "md" && "text-[17px] md:text-[22px]",
        size === "lg" && "text-[28px] md:text-[40px]",
        className,
      )}
    >
      Jastip Premium
    </span>
  );
}
