import { describe, expect, it } from "vitest";
import { randomCode, utmLinkInputSchema } from "./utm-link";

const ok = {
  name: "Story diskon Des",
  shortCode: "",
  destinationPath: "/katalog",
  utmSource: "instagram",
  utmMedium: "story",
  utmCampaign: "last-call-dec",
  utmContent: "",
};
const msg = (v: unknown) => {
  const r = utmLinkInputSchema.safeParse(v);
  return r.success ? null : r.error.issues[0]!.message;
};

describe("utmLinkInputSchema", () => {
  it("accepts a link and nulls blank code and content", () => {
    const r = utmLinkInputSchema.parse(ok);
    expect(r.shortCode).toBeNull();
    expect(r.utmContent).toBeNull();
  });
  it("lowercases UTM values and rejects bad characters", () => {
    expect(utmLinkInputSchema.parse({ ...ok, utmCampaign: "Last-Call" }).utmCampaign).toBe(
      "last-call",
    );
    expect(msg({ ...ok, utmCampaign: "last call" })).toMatch(/Campaign/);
  });
  it("only allows on-site destinations", () => {
    expect(msg({ ...ok, destinationPath: "https://evil.example" })).toMatch(/dalam situs/);
    expect(msg({ ...ok, destinationPath: "//evil.example" })).toMatch(/dalam situs/);
    expect(msg({ ...ok, destinationPath: "/katalog?x=1" })).toMatch(/dalam situs/);
    expect(msg({ ...ok, destinationPath: "/produk/samba" })).toBeNull();
  });
  it("validates a custom short code", () => {
    expect(msg({ ...ok, shortCode: "ab" })).toMatch(/3 sampai 24/);
    expect(utmLinkInputSchema.parse({ ...ok, shortCode: "IGBio" }).shortCode).toBe("igbio");
  });
});

describe("randomCode", () => {
  it("makes a 6 character code without look-alike characters", () => {
    for (let i = 0; i < 50; i++) expect(randomCode()).toMatch(/^[a-hj-km-np-z2-9]{6}$/);
  });
});
