"use client";

import { useEffect } from "react";
import { useTerakhirDilihat } from "@/stores/terakhir-dilihat";

/** Mencatat produk yang sedang dibuka ke riwayat lokal. Tidak merender apa pun. */
export function RecordView({ productId }: { productId: string }) {
  const push = useTerakhirDilihat((s) => s.push);
  useEffect(() => push(productId), [push, productId]);
  return null;
}
