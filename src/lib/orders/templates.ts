import { formatRupiah } from "../format";
import { buildWaUrl } from "../whatsapp";

/** Templat pesan WhatsApp untuk pembeli (ORDERS 6). Admin melihat dan boleh mengubah teksnya sebelum mengirim. */
export const WA_TEMPLATES = [
  { key: "order_received", label: "Pesanan diterima" },
  { key: "stock_confirmed", label: "Stok ada semua" },
  { key: "partially_confirmed", label: "Sebagian tersedia" },
  { key: "awaiting_payment", label: "Minta pembayaran" },
  { key: "payment_reminder", label: "Pengingat bayar" },
  { key: "payment_received", label: "Pembayaran diterima" },
  { key: "payment_rejected", label: "Bukti belum bisa diterima" },
  { key: "ready", label: "Siap diambil atau dikirim" },
  { key: "completed", label: "Terima kasih" },
  { key: "cancelled", label: "Pesanan dibatalkan" },
] as const;
export type WaTemplateKey = (typeof WA_TEMPLATES)[number]["key"];

export const isTemplateKey = (v: string): v is WaTemplateKey =>
  WA_TEMPLATES.some((t) => t.key === v);

export interface TemplateContext {
  name: string;
  number: string;
  statusUrl: string;
  total: number;
  /** Sisa yang harus dibayar. */
  remaining: number;
  deadlineText?: string | null;
  rejectReason?: string | null;
  cancelReason?: string | null;
}

const first = (name: string): string => name.trim().split(/\s+/)[0] || "kak";

export function renderTemplate(key: WaTemplateKey, c: TemplateContext): string {
  const hi = `Hai ${first(c.name)}, `;
  const ref = `(order ${c.number})`;
  const link = `Status pesanan: ${c.statusUrl}`;
  switch (key) {
    case "order_received":
      return `${hi}Titipanmu sudah kami terima ${ref}. Admin cek stok di JPO dulu, nanti kami kabari. ${link}`;
    case "stock_confirmed":
      return `${hi}semua barang di pesananmu ${ref} tersedia. Total ${formatRupiah(c.total)}. Pembayaran menyusul di pesan berikutnya. ${link}`;
    case "partially_confirmed":
      return `${hi}sebagian barang di pesananmu ${ref} tersedia atau harganya berubah. Cek rinciannya di sini, lalu kabari kami mau lanjut atau tidak. ${link}`;
    case "awaiting_payment":
      return `${hi}stok pesananmu ${ref} sudah aman. Total ${formatRupiah(c.total)}${c.remaining !== c.total ? `, sisa ${formatRupiah(c.remaining)}` : ""}. Transfer${c.deadlineText ? ` sebelum ${c.deadlineText}` : ""}, lalu unggah bukti di halaman status. ${link}`;
    case "payment_reminder":
      return `${hi}pengingat ramah: pesananmu ${ref} masih menunggu pembayaran ${formatRupiah(c.remaining)}${c.deadlineText ? ` (batas ${c.deadlineText})` : ""}. Kalau sudah transfer, unggah buktinya ya. ${link}`;
    case "payment_received":
      return `${hi}pembayaran untuk pesananmu ${ref} sudah kami terima. Barang kami beli di JPO dan kabari lagi kalau sudah siap. ${link}`;
    case "payment_rejected":
      return `${hi}bukti bayar untuk pesananmu ${ref} belum bisa kami terima${c.rejectReason ? `: ${c.rejectReason}` : ""}. Boleh unggah ulang di halaman status. ${link}`;
    case "ready":
      return `${hi}pesananmu ${ref} sudah siap. Kita atur waktu serah terimanya lewat chat ini ya. ${link}`;
    case "completed":
      return `${hi}terima kasih sudah titip di Jastip Premium ${ref}. Kalau ada yang kurang pas, kabari kami ya.`;
    case "cancelled":
      return `${hi}pesananmu ${ref} dibatalkan${c.cancelReason ? `: ${c.cancelReason}` : ""}. Kalau ini keliru, kabari kami di sini.`;
  }
}

/** Template yang paling masuk akal untuk status sekarang, supaya satu ketukan cukup. */
export function suggestedTemplate(status: string, paymentState: string): WaTemplateKey {
  switch (status) {
    case "submitted":
      return "order_received";
    case "stock_checked":
      return "stock_confirmed";
    case "partially_confirmed":
      return "partially_confirmed";
    case "awaiting_payment":
      return paymentState === "unpaid" ? "awaiting_payment" : "payment_reminder";
    case "paid":
    case "purchased":
    case "packed":
      return "payment_received";
    case "ready":
    case "delivered":
      return "ready";
    case "completed":
      return "completed";
    default:
      return "cancelled";
  }
}

export const waLinkFor = (whatsapp: string, text: string): string => buildWaUrl(whatsapp, text);
