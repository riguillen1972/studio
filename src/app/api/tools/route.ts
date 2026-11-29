import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { runTool } from "@/ai/flows/run-tool";
import { resolveModel } from "@/lib/plans";
import { checkUsage, recordUsage, getUserTier } from "@/lib/usage";
import { logInteraction, promptFrom } from "@/lib/activity";
import { addCrisisLinesToResult, detectConcern } from "@/lib/safety";
import { classInstructionsFor } from "@/lib/class-material";
import { requestContext } from "@/lib/request-context";

// Import all existing flows to route to them
import { generateExplanation } from "@/ai/flows/generate-explanation";
import { provideHomeworkHints } from "@/ai/flows/provide-homework-hints";
import { summarizeText } from "@/ai/flows/summarize-text";
import { scanHomework } from "@/ai/flows/scan-homework-flow";
import { generateQuiz } from "@/ai/flows/generate-quiz";
import { generateQuizFromScan } from "@/ai/flows/generate-quiz-from-scan";
import { getBibleVerse } from "@/ai/flows/get-bible-verse";
import { generateFlashcards } from "@/ai/flows/generate-flashcards";
import { getFriendlyAdvice } from "@/ai/flows/get-friendly-advice";
import { generateMiniApp } from "@/ai/flows/generate-mini-app";
import { interactWithMiniApp } from "@/ai/flows/interact-with-mini-app";
import { webTutor } from "@/ai/flows/web-tutor";
import { focusRecommend } from "@/ai/flows/focus-recommend";
import { examOracle } from "@/ai/flows/exam-oracle";
import { knowledgeGap } from "@/ai/flows/knowledge-gap";
import { mvPlanner } from "@/ai/flows/mv-study-planner";
import { smartSummarizer as newSmartSummarizer } from "@/ai/flows/smart-summarizer";
import { conceptStoryteller } from "@/ai/flows/concept-storyteller";
import { debateMode } from "@/ai/flows/debate-mode";
import { curiosityRabbitHole } from "@/ai/flows/curiosity-rabbit-hole";
import { personalityTutor } from "@/ai/flows/personality-tutor";
import { makeItClick } from "@/ai/flows/make-it-click";
import { feynmanMode } from "@/ai/flows/feynman-mode";
import { deepUnderstanding } from "@/ai/flows/deep-understanding";
import { mentalModel } from "@/ai/flows/mental-model";
import { essayBrutalist } from "@/ai/flows/essay-brutalist";
import { crossSubject } from "@/ai/flows/cross-subject";
import { metacognition } from "@/ai/flows/metacognition";
import { professorMode } from "@/ai/flows/professor-mode";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Missing or invalid authorization header" }, { status: 401 });
    }

    const token = authHeader.split(" ")[1];
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tier")
      .eq("id", user.id)
      .single();
      
    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const { toolId, input, model, classId, contextPackId } = body;
    
    if (!toolId) {
      return NextResponse.json({ error: "Missing toolId" }, { status: 400 });
    }

    // The plan decides the model the flow runs on, then the monthly limit applies
    const usageModel = resolveModel(await getUserTier(user.id), input?.model ?? model);
    if (!input || typeof input !== "object") {
      return NextResponse.json({ error: "Missing input" }, { status: 400 });
    }
    input.model = usageModel;
    const usageError = await checkUsage(user.id, usageModel);
    if (usageError) {
      return NextResponse.json({ error: usageError }, { status: 402 });
    }

    // Phase 3 - Fetch context pack if provided and inject into groundingContext
    if (contextPackId) {
      const { data: contextPack, error: cpError } = await supabase
        .from("context_packs")
        .select("class_id, teacher_id, content_parsed, rubric")
        .eq("id", contextPackId)
        .single();

      // Only the pack's teacher or a student enrolled in its class may use it
      let canUse = !cpError && !!contextPack && contextPack.teacher_id === user.id;
      if (!cpError && contextPack && !canUse) {
        const { data: enrollment } = await supabase
          .from("enrollments")
          .select("class_id")
          .eq("class_id", contextPack.class_id)
          .eq("student_id", user.id)
          .maybeSingle();
        canUse = !!enrollment;
      }

      if (canUse && contextPack) {
        // Build grounding context string
        let groundingData = `[Context Pack Data]:\n${contextPack.content_parsed || ""}\n`;
        if (contextPack.rubric) {
          groundingData += `\n[Grading Rubric]:\n${contextPack.rubric}\n`;
        }
        
        // Append to existing groundingContext or set it
        if (input.groundingContext) {
          input.groundingContext = `${groundingData}\n\n${input.groundingContext}`;
        } else {
          input.groundingContext = groundingData;
        }
      }
    }

    const classInstructions = await classInstructionsFor(user.id);
    let result;

    await requestContext.run({ classInstructions }, async () => {
    switch (toolId) {
      // Phase 0/Legacy routing
      case "generateExplanation":
        result = await generateExplanation(input);
        break;
      case "provideHomeworkHints":
        result = await provideHomeworkHints(input);
        break;
      case "summarizeText":
        result = await summarizeText(input);
        break;
      case "scanHomework":
        result = await scanHomework(input);
        break;
      case "generateQuiz":
        result = await generateQuiz(input);
        break;
      case "generateQuizFromScan":
        result = await generateQuizFromScan(input);
        break;
      case "getBibleVerse":
        result = await getBibleVerse(input);
        break;
      case "generateFlashcards":
        result = await generateFlashcards(input);
        break;
      case "getFriendlyAdvice":
        result = await getFriendlyAdvice(input);
        break;
      case "generateMiniApp":
        result = await generateMiniApp(input);
        break;
      case "interactWithMiniApp":
        result = await interactWithMiniApp(input);
        break;
      case "runTool":
        result = await runTool(input);
        break;
      case "webTutor":
        result = await webTutor(input);
        break;
      case "focusRecommend":
        result = await focusRecommend(input);
        break;
      case "examOracle":
        result = await examOracle(input);
        break;
      case "knowledgeGap":
        result = await knowledgeGap(input);
        break;
      case "mvPlanner":
        result = await mvPlanner(input);
        break;
      case "smartSummarizer":
        result = await newSmartSummarizer(input);
        break;
      case "conceptStoryteller":
        result = await conceptStoryteller(input);
        break;
      case "debateMode":
        result = await debateMode(input);
        break;
      case "curiosityRabbitHole":
        result = await curiosityRabbitHole(input);
        break;
      case "personalityTutor":
        result = await personalityTutor(input);
        break;
      case "makeItClick":
        result = await makeItClick(input);
        break;
      case "feynmanMode":
        result = await feynmanMode(input);
        break;
      case "deepUnderstanding":
        result = await deepUnderstanding(input);
        break;
      case "mentalModel":
        result = await mentalModel(input);
        break;
      case "essayBrutalist":
        result = await essayBrutalist(input);
        break;
      case "crossSubject":
        result = await crossSubject(input);
        break;
      case "metacognition":
        result = await metacognition(input);
        break;
      case "professorMode":
        result = await professorMode(input);
        break;
      default:
        result = undefined;
    }
    });
    if (result === undefined) return NextResponse.json({ error: `Unknown toolId: ${toolId}` }, { status: 404 });

    // Safety net: a worried message always gets the crisis lines, even if the AI left them out
    if (detectConcern(promptFrom(input))) result = addCrisisLinesToResult(result);

    const totalTokens = (result as { totalTokens?: number } | undefined)?.totalTokens ?? 0;
    await Promise.all([
      recordUsage(user.id, usageModel, totalTokens).catch((e) => console.error("Failed to record token usage:", e)),
      logInteraction(user.id, toolId, input, result, usageModel),
    ]);

    return NextResponse.json(result);

  } catch (error: any) {
    console.error("Error in /api/tools:", error);
    return NextResponse.json(
      { error: "Internal server error" }, 
      { status: 500 }
    );
  }
}
