"use client";

import { useSyncExternalStore } from "react";
import { IconWifiOff } from "@/components/ui/icons";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Banner saat koneksi putus. Titipan tetap tersimpan di perangkat. */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div
      role="status"
      className="bg-ink fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] text-white"
    >
      <IconWifiOff size={16} />
      Kamu sedang offline. Titipan tetap tersimpan di perangkat ini.
    </div>
  );
}
