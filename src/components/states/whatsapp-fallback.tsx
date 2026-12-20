"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconCheck, IconCopy, IconWhatsApp } from "@/components/ui/icons";

/**
 * Jaring pengaman alur terpenting: WhatsApp tidak terbuka (sering di in-app browser Instagram/TikTok).
 * Menyediakan salin pesan lengkap dan buka WhatsApp Web.
 */
export function WhatsAppFallback({ message, number }: { message: string; number: string }) {
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  const webUrl = `https://web.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(message)}`;

  return (
    <section
      className="bg-bone mx-auto max-w-lg rounded-lg p-6 md:p-8"
      aria-labelledby="wa-fallback-title"
    >
      <h2 id="wa-fallback-title" className="font-display text-[32px] leading-tight font-semibold">
        WhatsApp tidak terbuka?
      </h2>
      <p className="text-ink-soft mt-2 text-[14px] leading-relaxed">
        Tenang, Titipan kamu aman. Salin pesannya lalu tempel di chat admin, atau buka WhatsApp Web.
        Kalau kamu membuka situs ini dari Instagram atau TikTok, coba buka di browser biasa.
      </p>
      <pre
        className="bg-lav mt-4 max-h-48 overflow-auto rounded-md p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap"
        tabIndex={0}
        aria-label="Pesan untuk admin"
      >
        {message}
      </pre>
      <div className="mt-5 flex flex-col gap-3">
        <Button
          onClick={copy}
          icon={copied === "ok" ? <IconCheck size={18} /> : <IconCopy size={18} />}
          fullWidth
        >
          {copied === "ok" ? "Tersalin" : "Salin pesan"}
        </Button>
        <ButtonLink
          href={webUrl}
          external
          variant="outline"
          icon={<IconWhatsApp size={18} />}
          fullWidth
        >
          Buka WhatsApp Web
        </ButtonLink>
      </div>
      <p role="status" className="text-muted mt-3 min-h-5 text-[12px]">
        {copied === "fail" ? "Gagal menyalin. Tekan lama pada pesan di atas lalu pilih Salin." : ""}
      </p>
    </section>
  );
}
