export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; field?: string };

export const fail = (
  error: string,
  field?: string,
): { ok: false; error: string; field?: string } => ({
  ok: false,
  error,
  field,
});
