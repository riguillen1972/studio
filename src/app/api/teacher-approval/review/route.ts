import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/api-auth";
import { reviewSchool } from "@/lib/school-review";
import { getAdminClient } from "@/lib/usage";

// Looking a school up can take a while
export const maxDuration = 120;

// Checks this teacher's school automatically, and confirms them if it's a real one
export async function POST(req: NextRequest) {
  const auth = await requireTeacher(req);
  if (auth.error) return auth.error;
  try {
    return NextResponse.json(await reviewSchool(getAdminClient(), auth.user.id));
  } catch (e) {
    console.error("School review error:", e);
    return NextResponse.json({ error: "Couldn't check your school. Please try again later." }, { status: 500 });
  }
}
