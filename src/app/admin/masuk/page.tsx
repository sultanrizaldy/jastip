import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";
import { Wordmark } from "@/components/brand/wordmark";

export const metadata: Metadata = { title: "Masuk admin", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="bg-bone grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[440px] rounded-xl bg-white p-8 md:p-10">
        <Wordmark />
        <p className="text-rasp mt-8 text-[11px] font-bold tracking-[0.14em] uppercase">
          Meja admin
        </p>
        <h1 className="font-display mt-2 text-[44px] leading-none font-semibold">
          Masuk <i className="text-rasp">dulu</i>
        </h1>
        <p className="text-ink-soft mt-3 text-[14px]">
          Tulis email admin. Kami kirim tautan masuk, tanpa kata sandi.
        </p>
        {error ? (
          <p
            role="alert"
            className="bg-rasp-tint text-rasp mt-4 rounded-md p-3 text-[13px] font-semibold"
          >
            Tautannya sudah kedaluwarsa atau sudah dipakai. Minta tautan baru.
          </p>
        ) : null}
        <LoginForm />
      </div>
    </main>
  );
}
