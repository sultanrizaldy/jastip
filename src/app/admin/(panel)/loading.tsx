import { Skeleton } from "@/components/ui/skeleton";

/**
 * Kerangka untuk semua halaman admin. Layout (sidebar, tab bawah) tetap tampil dan area konten langsung
 * diisi kerangka dengan ukuran akhir yang mirip, jadi pindah halaman terasa seketika walau datanya masih
 * dimuat. Halaman yang punya bentuk sendiri bisa menambah `loading.tsx` di foldernya.
 */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat…</span>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-12 w-72 max-w-full" />
      <div className="mt-8 flex gap-3">
        <Skeleton className="h-11 w-full max-w-md" />
        <Skeleton className="h-11 w-24" rounded="rounded-full" />
      </div>
      <ul className="mt-8 space-y-3">
        {Array.from({ length: 7 }, (_, i) => (
          <li key={i}>
            <Skeleton className="h-[72px] w-full" rounded="rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  );
}
