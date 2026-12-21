/** "6281234567890" -> "0812 •••• 7890". Dipakai di daftar admin agar nomor tidak terbaca sekilas. */
export function maskWhatsapp(whatsapp: string): string {
  const local = whatsapp.startsWith("62") ? `0${whatsapp.slice(2)}` : whatsapp;
  if (local.length < 8) return "••••";
  return `${local.slice(0, 4)} •••• ${local.slice(-4)}`;
}
