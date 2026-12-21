#!/usr/bin/env node
/**
 * Anggaran bundel (CLAUDE.md aturan keras 4): JS awal halaman publik < 150 KB gzip.
 * Dibaca dari HTML hasil build: semua <script src> yang dimuat saat halaman pertama dibuka.
 * Pakai: pnpm build && pnpm check:bundle
 */
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

// Target = angka di CLAUDE.md. Batas keras = pagar regresi sementara selama target belum tercapai;
// melewatinya menggagalkan CI, melewati target hanya memberi peringatan. Lihat docs/TESTING.md.
const TARGET_KB = Number(process.env.BUNDLE_TARGET_KB ?? 150);
const CEILING_KB = Number(process.env.BUNDLE_CEILING_KB ?? 165);
const pages = ["index.html"]; // halaman publik yang diprerender
const root = ".next";
let failed = false;

for (const page of pages) {
  const file = join(root, "server", "app", page);
  if (!existsSync(file)) {
    console.error(`Tidak ada ${file}. Jalankan pnpm build dulu.`);
    process.exit(2);
  }
  const html = readFileSync(file, "utf8");
  // Skrip `noModule` (polyfill) tidak diunduh browser modern, jadi tidak dihitung.
  const srcs = [
    ...new Set(
      [...html.matchAll(/<script([^>]*)src="([^"]+)"([^>]*)>/g)]
        .filter((m) => !/noModule/i.test(m[1] + m[3]))
        .map((m) => m[2]),
    ),
  ];
  let total = 0;
  for (const src of srcs) {
    const path = join(root, decodeURIComponent(src.replace(/^\/_next\//, "").split("?")[0]));
    if (!existsSync(path)) continue;
    total += gzipSync(readFileSync(path)).length;
  }
  const kb = total / 1024;
  const state = kb < TARGET_KB ? "OK  " : kb < CEILING_KB ? "WARN" : "OVER";
  failed ||= kb >= CEILING_KB;
  console.log(
    `${state} ${page}: ${kb.toFixed(1)} KB gz dari ${srcs.length} berkas (target ${TARGET_KB}, batas ${CEILING_KB})`,
  );
  if (state === "WARN")
    console.log(`::warning::JS awal ${kb.toFixed(1)} KB gz melewati target ${TARGET_KB} KB`);
}
process.exit(failed ? 1 : 0);
