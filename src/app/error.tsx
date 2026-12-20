"use client";

import { ErrorState } from "@/components/states/error-state";
import { Button } from "@/components/ui/button";

/** Batas galat tingkat rute. Hanya `digest` yang ditampilkan: tidak ada detail teknis dan tidak ada data pembeli. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main">
      <ErrorState
        code="500"
        title="Ada yang salah di sisi kami"
        reference={error.digest}
        action={<Button onClick={reset}>Coba lagi</Button>}
      >
        Titipan kamu aman di perangkat ini. Coba muat ulang, atau chat admin kalau masih bermasalah.
      </ErrorState>
    </main>
  );
}
