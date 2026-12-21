import { AwsClient } from "aws4fetch";
import { isPrivateBucket, type Bucket, type StorageDriver, type UploadTarget } from "./types";

export interface S3Config {
  /** Mis. https://<akun>.r2.cloudflarestorage.com atau https://s3.<region>.amazonaws.com */
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Berisi `product-images/…` dan `marketing-assets/…`. Boleh diberi domain publik. */
  publicBucket: string;
  /** Berisi bukti bayar. Tidak boleh punya domain publik. */
  privateBucket: string;
}

const REQUIRED = [
  "S3_ENDPOINT",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "S3_PUBLIC_BUCKET",
  "S3_PRIVATE_BUCKET",
] as const;

/** Membaca konfigurasi dari env. Pesan galat menyebut variabel yang kurang, tanpa menampilkan nilainya. */
export function s3ConfigFromEnv(env: Record<string, string | undefined> = process.env): S3Config {
  const missing = REQUIRED.filter((k) => !env[k]);
  if (missing.length > 0)
    throw new Error(`STORAGE_DRIVER=s3 butuh variabel: ${missing.join(", ")}`);
  if (env.S3_PUBLIC_BUCKET === env.S3_PRIVATE_BUCKET)
    throw new Error(
      "S3_PUBLIC_BUCKET dan S3_PRIVATE_BUCKET harus berbeda supaya bukti bayar tidak ikut publik",
    );
  return {
    endpoint: env.S3_ENDPOINT!.replace(/\/$/, ""),
    region: env.S3_REGION || "auto",
    accessKeyId: env.S3_ACCESS_KEY_ID!,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    publicBucket: env.S3_PUBLIC_BUCKET!,
    privateBucket: env.S3_PRIVATE_BUCKET!,
  };
}

const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");

/** Tempat objek: bucket privat memakai path apa adanya; bucket publik diberi awalan nama bucket logis. */
export function locate(
  cfg: S3Config,
  bucket: Bucket,
  path: string,
): { s3Bucket: string; key: string } {
  const clean = path.replace(/^\//, "");
  if (clean.split("/").includes("..")) throw new Error("Path tidak valid");
  return isPrivateBucket(bucket)
    ? { s3Bucket: cfg.privateBucket, key: clean }
    : { s3Bucket: cfg.publicBucket, key: `${bucket}/${clean}` };
}

/** Driver S3-kompatibel (Cloudflare R2, AWS S3, MinIO) memakai SigV4 lewat aws4fetch, tanpa SDK besar. */
export class S3Driver implements StorageDriver {
  readonly name = "s3" as const;
  private readonly aws: AwsClient;

  constructor(private readonly cfg: S3Config) {
    this.aws = new AwsClient({
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
      region: cfg.region,
      service: "s3",
      // The default is ten retries with backoff on any 5xx; a failed upload should surface in seconds.
      retries: 2,
    });
  }

  private url(bucket: Bucket, path: string): string {
    const { s3Bucket, key } = locate(this.cfg, bucket, path);
    return `${this.cfg.endpoint}/${encodeURIComponent(s3Bucket)}/${encodeKey(key)}`;
  }

  async createUploadTarget(
    bucket: Bucket,
    path: string,
    contentType: string,
  ): Promise<UploadTarget> {
    const url = new URL(this.url(bucket, path));
    url.searchParams.set("X-Amz-Expires", "600");
    // aws4fetch leaves Content-Type out of the signature unless allHeaders is set. Signing it makes the
    // storage refuse any upload whose type differs from the one the server planned.
    const signed = await this.aws.sign(url.toString(), {
      method: "PUT",
      headers: { "Content-Type": contentType },
      aws: { signQuery: true, allHeaders: true },
    });
    return { driver: "s3", bucket, path, url: signed.url, contentType };
  }

  async put(bucket: Bucket, path: string, data: ArrayBuffer | Uint8Array, contentType: string) {
    const res = await this.aws.fetch(this.url(bucket, path), {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: data as BodyInit,
    });
    if (!res.ok) throw new Error(`Unggah gagal (${res.status})`);
  }

  async remove(bucket: Bucket, paths: readonly string[]) {
    for (const p of paths) {
      const res = await this.aws.fetch(this.url(bucket, p), { method: "DELETE" });
      // S3 and R2 answer 204 even when the key is gone; anything else is a real failure.
      if (!res.ok && res.status !== 404) throw new Error(`Hapus gagal (${res.status})`);
    }
  }

  async signedUrl(bucket: Bucket, path: string, expiresInSeconds: number): Promise<string> {
    const url = new URL(this.url(bucket, path));
    url.searchParams.set("X-Amz-Expires", String(Math.max(1, Math.min(604_800, expiresInSeconds))));
    const signed = await this.aws.sign(url.toString(), { method: "GET", aws: { signQuery: true } });
    return signed.url;
  }
}
