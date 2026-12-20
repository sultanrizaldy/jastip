"use client";

import { useState } from "react";
import { IconCheck, IconCopy, IconWhatsApp } from "@/components/ui/icons";
import { buildWaUrl } from "@/lib/whatsapp";

/** Baris Share: WhatsApp dan salin tautan. Kartu IG Story/TikTok ikut di F2 (kartu share). */
export function ShareRow({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  const pill =
    "rounded-pill border-line-strong hover:bg-bone inline-flex min-h-11 items-center gap-2 border px-4 text-[13px] font-semibold";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted mr-1 text-[12px] font-bold tracking-[0.1em] uppercase">
        Share
      </span>
      <a
        className={pill}
        target="_blank"
        rel="noopener noreferrer"
        href={buildWaUrl("", `${title}`).replace("wa.me//", "wa.me/")}
        onClick={(e) => {
          e.preventDefault();
          window.open(
            `https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`,
            "_blank",
            "noopener,noreferrer",
          );
        }}
      >
        <IconWhatsApp size={16} /> WhatsApp
      </a>
      <button
        type="button"
        className={pill}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            /* clipboard tidak tersedia: abaikan */
          }
        }}
      >
        {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}{" "}
        {copied ? "Tersalin" : "Copy link"}
      </button>
    </div>
  );
}
