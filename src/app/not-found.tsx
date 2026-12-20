import { ErrorState } from "@/components/states/error-state";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div>
      <ErrorState
        code="404"
        title="Halaman ini tidak ada"
        action={
          <>
            <ButtonLink href="/">Ke beranda</ButtonLink>
            <ButtonLink href="/katalog" variant="outline">
              Lihat katalog
            </ButtonLink>
          </>
        }
      >
        Mungkin tautannya sudah lama atau barangnya sudah tidak tayang. Coba cari di katalog.
      </ErrorState>
    </div>
  );
}
