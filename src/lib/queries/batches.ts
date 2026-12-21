import { fixturesEnabled } from "../fixtures";
import { createPublicClient } from "../supabase/public";
import { TAGS, cached } from "./cache";

export interface OpenBatch {
  name: string;
  closesAt: string;
}

async function getOpenBatchUncached(): Promise<OpenBatch | null> {
  const { data, error } = await createPublicClient()
    .from("batches")
    .select("name, closes_at")
    .eq("status", "open")
    .limit(1);
  if (error) throw error;
  const r = data?.[0];
  return r && new Date(r.closes_at).getTime() > Date.now()
    ? { name: String(r.name), closesAt: String(r.closes_at) }
    : null;
}

const cachedOpenBatch = cached(getOpenBatchUncached, ["open-batch"], {
  tags: [TAGS.marketing],
  revalidate: 60,
});

/** Batch yang sedang terbuka, untuk catatan di layar data pembeli. Null bila tidak ada atau sudah lewat. */
export const getOpenBatch = (): Promise<OpenBatch | null> =>
  fixturesEnabled()
    ? Promise.resolve({ name: "Batch 12", closesAt: "2027-12-26T11:00:00.000Z" })
    : cachedOpenBatch();
