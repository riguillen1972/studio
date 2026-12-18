import { NextRequest, NextResponse } from "next/server";
import { writtenElaLessons } from "@/lib/ela/content";
import { elaAccessError } from "../access";

// The ELA lessons that have been written: { ids: string[] }
export async function GET(req: NextRequest) {
  const denied = await elaAccessError(req);
  if (denied) return denied;
  return NextResponse.json({ ids: await writtenElaLessons() });
}
