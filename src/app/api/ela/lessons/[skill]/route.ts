import { NextRequest, NextResponse } from "next/server";
import { elaLesson } from "@/lib/ela/content";
import { elaAccessError } from "../../access";

// One ELA lesson: { lesson }
export async function GET(req: NextRequest, { params }: { params: Promise<{ skill: string }> }) {
  const denied = await elaAccessError(req);
  if (denied) return denied;
  const lesson = await elaLesson((await params).skill);
  if (!lesson) return NextResponse.json({ error: "That lesson hasn't been written yet." }, { status: 404 });
  return NextResponse.json({ lesson });
}
