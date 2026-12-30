// Server-only: the private key the owner pastes into Claude. Only its fingerprint is stored.

import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAppAdmin } from "@/lib/teacher-approval";

export const makeKey = () => `sc_${randomBytes(32).toString("base64url")}`;
export const fingerprint = (key: string) => createHash("sha256").update(key).digest("hex");

/** The key sent with a request, from the Authorization or X-API-Key header. Never from the address. */
export function keyFrom(headers: Headers): string | null {
  const key = headers.get("x-api-key") ?? headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return /^sc_[A-Za-z0-9_-]{43}$/.test(key.trim()) ? key.trim() : null;
}

/** Whose key this is, if it works and they're still an owner. */
export async function ownerOfKey(db: SupabaseClient, key: string | null): Promise<string | null> {
  if (!key) return null;
  const { data, error } = await db.from("connector_keys").select("user_id").eq("key_hash", fingerprint(key)).maybeSingle();
  if (error || !data || !(await isAppAdmin(db, data.user_id))) return null;
  await db.from("connector_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", data.user_id);
  return data.user_id;
}
