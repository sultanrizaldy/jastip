"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/client";
import { useTerakhirDilihat } from "@/stores/terakhir-dilihat";

/** Mencatat produk yang sedang dibuka ke riwayat lokal. Tidak merender apa pun. */
export function RecordView({ productId }: { productId: string }) {
  const push = useTerakhirDilihat((s) => s.push);
  useEffect(() => push(productId), [push, productId]);
  useEffect(() => track("product_view", undefined, productId), [productId]);
  return null;
}
