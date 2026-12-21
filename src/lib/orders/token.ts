const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Token tautan status: 22 karakter acak (sekitar 131 bit), tidak bisa ditebak. */
export function newPublicToken(): string {
  const bytes = new Uint8Array(22);
  crypto.getRandomValues(bytes);
  // 248 = 4 * 62; membuang nilai di atasnya menghindari bias modulo.
  let out = "";
  for (const b of bytes) {
    let v = b;
    while (v >= 248) v = crypto.getRandomValues(new Uint8Array(1))[0]!;
    out += ALPHABET[v % 62];
  }
  return out;
}

export const isPublicToken = (s: string): boolean => /^[A-Za-z0-9]{22}$/.test(s);
