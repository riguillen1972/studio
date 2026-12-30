import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { fingerprint, makeKey } from "@/lib/connector/key";
import { getAdminClient } from "@/lib/usage";

const failed = (what: string, error: unknown) => {
  console.error(`Connector key ${what} failed:`, error);
  return NextResponse.json({ error: "That didn't work. Please try again." }, { status: 500 });
};

// Whether a key exists. The key itself can't be shown again.
export async function GET(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;
  const { data, error } = await getAdminClient().from("connector_keys").select("created_at, last_used_at").eq("user_id", who.userId).maybeSingle();
  return error ? failed("lookup", error) : NextResponse.json({ key: data });
}

// Make a key, replacing the old one
export async function POST(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;
  const key = makeKey();
  const { error } = await getAdminClient().from("connector_keys").upsert(
    { user_id: who.userId, key_hash: fingerprint(key), created_at: new Date().toISOString(), last_used_at: null }, { onConflict: "user_id" });
  return error ? failed("save", error) : NextResponse.json({ secret: key }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(req: NextRequest) {
  const who = await requireAdmin(req);
  if ("error" in who) return who.error;
  const { error } = await getAdminClient().from("connector_keys").delete().eq("user_id", who.userId);
  return error ? failed("delete", error) : NextResponse.json({ key: null });
}
