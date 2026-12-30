import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/usage";
import { keyFrom, ownerOfKey } from "@/lib/connector/key";
import { answer } from "@/lib/connector/rpc";

// The address the owner's Claude account connects to. Every request needs the owner's private key.
export async function POST(req: NextRequest) {
  const refused = () => NextResponse.json({ error: "Missing or invalid key" }, { status: 401 });
  const key = keyFrom(req.headers);
  if (!key) return refused();
  const db = getAdminClient();
  const ownerId = await ownerOfKey(db, key);
  if (!ownerId) return refused();

  const message = await req.json().catch(() => null);
  const reply = await answer(db, ownerId, message);
  return reply ? NextResponse.json(reply, { headers: { "Cache-Control": "no-store" } }) : new NextResponse(null, { status: 202 });
}

// No live stream and no sessions to end
const notAllowed = () => new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
export { notAllowed as GET, notAllowed as DELETE };
