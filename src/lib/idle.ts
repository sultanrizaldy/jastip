/**
 * Menjalankan `fn` saat browser idle (maks `timeout` ms), lalu mengembalikan fungsi pembatal.
 * Safari lama belum punya requestIdleCallback; tipe DOM menganggapnya selalu ada.
 */
export function whenIdle(fn: () => void, timeout = 3000): () => void {
  const ric = (window as Partial<Window>).requestIdleCallback;
  if (typeof ric === "function") {
    const id = ric.call(window, fn, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(fn, Math.min(timeout, 1500));
  return () => clearTimeout(id);
}
