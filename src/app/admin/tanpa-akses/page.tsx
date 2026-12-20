import { ErrorState } from "@/components/states/error-state";
import { ButtonLink } from "@/components/ui/button";

export default function NoAccess() {
  return (
    <main className="bg-bone min-h-dvh">
      <ErrorState
        code="403"
        title="Kamu tidak punya akses ke halaman ini"
        action={<ButtonLink href="/admin">Kembali ke dashboard</ButtonLink>}
      >
        Minta pemilik toko memberi peran yang sesuai.
      </ErrorState>
    </main>
  );
}
