import Link from "next/link";
import { IconHeart } from "@/components/ui/icons";
import { SavedCount } from "./saved-count";

/** Ikon hati di header menuju /tersimpan. Server component; hitungan dimuat malas di klien. */
export function SavedLink({ className }: { className?: string }) {
  return (
    <Link
      href="/tersimpan"
      aria-label="Tersimpan"
      className={`hover:bg-bone relative inline-grid size-11 place-items-center rounded-full ${className ?? ""}`}
    >
      <IconHeart size={22} />
      <SavedCount />
    </Link>
  );
}
