"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False saat render server dan hidrasi pertama, true setelahnya. Mencegah beda markup untuk data localStorage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
