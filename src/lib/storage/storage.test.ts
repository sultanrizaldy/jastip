import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createStorage } from "./factory";
import { locate, S3Driver, s3ConfigFromEnv, type S3Config } from "./s3";
import { planUpload } from "../actions/storage-plan";

const ENV = {
  S3_ENDPOINT: "https://acct.r2.cloudflarestorage.com/",
  S3_ACCESS_KEY_ID: "AKIDEXAMPLE",
  S3_SECRET_ACCESS_KEY: "secret-example",
  S3_PUBLIC_BUCKET: "jastip-public",
  S3_PRIVATE_BUCKET: "jastip-private",
};
const CFG: S3Config = s3ConfigFromEnv(ENV);

afterEach(() => vi.unstubAllGlobals());

describe("s3ConfigFromEnv", () => {
  it("names every missing variable without printing values", () => {
    expect(() => s3ConfigFromEnv({ S3_ENDPOINT: "https://x" })).toThrow(
      /S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BUCKET, S3_PRIVATE_BUCKET/,
    );
  });

  it("refuses one bucket for both public and private files", () => {
    expect(() => s3ConfigFromEnv({ ...ENV, S3_PRIVATE_BUCKET: "jastip-public" })).toThrow(
      /harus berbeda/,
    );
  });

  it("trims the trailing slash and defaults the region to auto", () => {
    expect(CFG.endpoint).toBe("https://acct.r2.cloudflarestorage.com");
    expect(CFG.region).toBe("auto");
  });
});

describe("locate", () => {
  it("keeps payment proofs in the private bucket, with no prefix", () => {
    expect(locate(CFG, "payment-proofs", "o1/a.webp")).toEqual({
      s3Bucket: "jastip-private",
      key: "o1/a.webp",
    });
  });

  it("prefixes public objects with the logical bucket name", () => {
    expect(locate(CFG, "product-images", "/p1/a.webp")).toEqual({
      s3Bucket: "jastip-public",
      key: "product-images/p1/a.webp",
    });
  });

  it("rejects path traversal", () => {
    expect(() => locate(CFG, "product-images", "../x.webp")).toThrow();
  });
});

describe("S3Driver", () => {
  it("presigns an upload that expires and signs the content type", async () => {
    const t = await new S3Driver(CFG).createUploadTarget(
      "product-images",
      "p1/a.webp",
      "image/webp",
    );
    expect(t.driver).toBe("s3");
    if (t.driver !== "s3") return;
    const u = new URL(t.url);
    expect(u.host).toBe("acct.r2.cloudflarestorage.com");
    expect(u.pathname).toBe("/jastip-public/product-images/p1/a.webp");
    expect(u.searchParams.get("X-Amz-Expires")).toBe("600");
    expect(u.searchParams.get("X-Amz-Signature")).toBeTruthy();
    expect(u.searchParams.get("X-Amz-SignedHeaders")).toContain("content-type");
  });

  it("signs a read URL and clamps the lifetime to seven days", async () => {
    const url = await new S3Driver(CFG).signedUrl("payment-proofs", "o1/a.webp", 10_000_000);
    const u = new URL(url);
    expect(u.pathname).toBe("/jastip-private/o1/a.webp");
    expect(u.searchParams.get("X-Amz-Expires")).toBe("604800");
  });

  it("treats a missing key as already removed but surfaces real failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    const d = new S3Driver(CFG);
    await expect(d.remove("payment-proofs", ["gone.webp"])).resolves.toBeUndefined();
    await expect(d.remove("payment-proofs", ["denied.webp"])).rejects.toThrow(/403/);
    expect((fetchMock.mock.calls[0]?.[0] as Request).method).toBe("DELETE");
  });

  it("uploads with the given content type and fails loudly", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      new S3Driver(CFG).put("payment-proofs", "o1/a.webp", new Uint8Array([1]), "image/webp"),
    ).rejects.toThrow(/500/);
  });
});

describe("createStorage", () => {
  const supa = () => ({}) as SupabaseClient;

  it("defaults to Supabase", () => {
    expect(createStorage(supa, {}).name).toBe("supabase");
  });

  it("selects S3 without touching Supabase", () => {
    const never = () => {
      throw new Error("supabase must not be built");
    };
    expect(createStorage(never, { ...ENV, STORAGE_DRIVER: "s3" }).name).toBe("s3");
  });

  it("rejects an unknown driver", () => {
    expect(() => createStorage(supa, { STORAGE_DRIVER: "ftp" })).toThrow(/tidak dikenal/);
  });
});

describe("planUpload", () => {
  it("sends product photos to the product bucket under the product id", () => {
    const id = "123e4567-e89b-42d3-a456-426614174000";
    expect(planUpload({ kind: "product", productId: id })).toEqual({
      bucket: "product-images",
      dir: id,
    });
    expect(planUpload({ kind: "product", productId: "../x" })).toBeNull();
  });

  it("sends marketing assets to a validated module folder", () => {
    expect(planUpload({ kind: "marketing", module: "hero" })).toEqual({
      bucket: "marketing-assets",
      dir: "hero",
    });
    expect(planUpload({ kind: "marketing", module: "../hero" })).toBeNull();
  });
});
