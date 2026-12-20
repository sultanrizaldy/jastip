"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { sendMagicLink, type MagicLinkState } from "@/lib/actions/auth";

const initial: MagicLinkState = { status: "idle" };

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, initial);
  if (state.status === "sent") {
    return (
      <div role="status" className="bg-lav mt-6 rounded-md p-4 text-[14px]">
        <p className="font-semibold">Cek emailmu.</p>
        <p className="mt-1">Kalau emailnya terdaftar sebagai admin, tautan masuk sudah dikirim.</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={state.status === "invalid" ? "Tulis email yang valid." : undefined}
      />
      {state.status === "error" ? (
        <p role="alert" className="text-rasp text-[13px] font-semibold">
          Belum bisa mengirim tautan. Coba lagi sebentar.
        </p>
      ) : null}
      <Button type="submit" fullWidth size="lg" loading={pending} loadingLabel="Mengirim…">
        Kirim tautan masuk
      </Button>
    </form>
  );
}
