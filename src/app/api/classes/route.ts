import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { approvalMessage, approveBySchoolEmail } from "@/lib/teacher-approval";

// No 0/O or 1/I/L, so codes are easy to read aloud and type
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makeJoinCode = () => Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing or invalid authorization header" }, { status: 401 });
    }
    const token = authHeader.split(" ")[1];
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, subject } = await req.json();

    const className = typeof name === "string" ? name.trim() : "";
    if (!className) {
      return NextResponse.json({ error: "Missing class name" }, { status: 400 });
    }
    if (className.length > 100) {
      return NextResponse.json({ error: "Keep the class name under 100 characters" }, { status: 400 });
    }

    // Verify user has teacher role
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== 'teacher') {
      return NextResponse.json({ error: "Only teachers can create classes" }, { status: 403 });
    }

    // New teachers need approval (a proven school email, or an owner) before they get a class code
    const waitingFor = approvalMessage(await approveBySchoolEmail(supabase, user.id));
    if (waitingFor) {
      return NextResponse.json({ error: waitingFor, code: "teacher_not_approved" }, { status: 403 });
    }

    // One class (one class code) per teacher. They can delete it to start a new one.
    const { count: existing } = await supabase
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("teacher_id", user.id);
    if (existing && existing > 0) {
      return NextResponse.json({ error: "You already have a class. Delete it first to create a new one." }, { status: 409 });
    }

    // A 6-character join code; tried again if it happens to match another class's code
    let newClass = null;
    let insertError = null;
    for (let attempt = 0; attempt < 5 && !newClass; attempt++) {
      ({ data: newClass, error: insertError } = await supabase
        .from("classes")
        .insert({
          teacher_id: user.id,
          name: className,
          subject: typeof subject === "string" ? subject.trim().slice(0, 100) || null : null,
          join_code: makeJoinCode(),
          // Research Mode can give direct answers, so a teacher turns it on deliberately
          settings: { allow_research_mode: false },
        })
        .select("*")
        .single());
      if (insertError && insertError.code !== "23505") break;
    }

    if (!newClass) {
      console.error("Class insert failed:", insertError);
      return NextResponse.json({ error: "Failed to create class" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: newClass });

  } catch (error) {
    console.error("Classes API POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing or invalid authorization header" }, { status: 401 });
    }
    const token = authHeader.split(" ")[1];
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // The role lives in profiles (not the login metadata) and decides taught vs. enrolled classes
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = profile?.role;

    if (role === 'teacher') {
      const { data: classes, error } = await supabase
        .from("classes")
        .select("*, enrollments(count)")
        .eq("teacher_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      // Map the Supabase response to include enrollment_count
      const formattedClasses = classes?.map(c => {
        const countData = c.enrollments && Array.isArray(c.enrollments) ? c.enrollments[0]?.count : 0;
        return {
          ...c,
          enrollment_count: parseInt(countData) || 0
        };
      });

      return NextResponse.json({ success: true, data: formattedClasses });
    } else {
      // For students, fetch classes they are enrolled in
      const { data: enrollments, error: fetchError } = await supabase
        .from("enrollments")
        .select(`
          class_id,
          classes (*)
        `)
        .eq("student_id", user.id);

      if (fetchError) {
        return NextResponse.json({ error: "Failed to fetch enrollments" }, { status: 500 });
      }

      const classes = (enrollments || [])
        .map(e => (Array.isArray(e.classes) ? e.classes[0] : e.classes))
        .filter(c => c && typeof c === "object" && c.id);
      return NextResponse.json({ success: true, data: classes });
    }
  } catch (error) {
    console.error("Classes API GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
