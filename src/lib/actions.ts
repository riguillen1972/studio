"use server";


import { z } from "zod";
import { generateExplanation, GenerateExplanationInput } from "@/ai/flows/generate-explanation";
import { provideHomeworkHints, ProvideHomeworkHintsInput } from "@/ai/flows/provide-homework-hints";
import { summarizeText, SummarizeTextInput } from "@/ai/flows/summarize-text";
import { scanHomework, ScanHomeworkInput } from "@/ai/flows/scan-homework-flow";
import { generateQuiz, GenerateQuizInput } from "@/ai/flows/generate-quiz";
import { generateQuizFromScan, GenerateQuizFromScanInput } from "@/ai/flows/generate-quiz-from-scan";
import { getBibleVerse, GetBibleVerseInput } from "@/ai/flows/get-bible-verse";
import { generateFlashcards, GenerateFlashcardsInput } from "@/ai/flows/generate-flashcards";
import { getFriendlyAdvice, GetFriendlyAdviceInput } from "@/ai/flows/get-friendly-advice";
import { generateMiniApp, GenerateMiniAppInput } from "@/ai/flows/generate-mini-app";
import { interactWithMiniApp, InteractWithMiniAppInput } from "@/ai/flows/interact-with-mini-app";
import { runTool, RunToolInput } from "@/ai/flows/run-tool";
import { webTutor, WebTutorInput } from "@/ai/flows/web-tutor";
import { mentorChat } from "@/ai/flows/mentor-chat";
import { MENTORS_BY_ID, isMentorId } from "@/lib/mentors";
import { getSkill } from "@/lib/quest/skills";
import type { LessonContent } from "@/lib/quest/lesson-types";
import { SupportedModel } from "@/ai/genkit";
import { createClient } from "@/lib/supabase/server";
import { resolveModel } from "@/lib/plans";
import { checkUsage, recordUsage, getAdminClient, getUserTier } from "@/lib/usage";
import { logInteraction, promptFrom } from "@/lib/activity";
import { addCrisisLinesToResult, detectConcern } from "@/lib/safety";
import { UserFacingError } from "@/lib/user-facing-error";
import { classInstructionsFor, lessonMaterialFor } from "@/lib/class-material";
import { requestContext } from "@/lib/request-context";
import { prewrittenLesson } from "@/lib/textbook-content";
import { bookAsText } from "@/lib/textbook-lesson";
import { canOpenMathTextbook } from "@/lib/textbook-access";
import { textbookPlanMessage } from "@/lib/textbook-plan";

// Simple in-memory rate limiter (per-user, per-minute)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_MAX = 30; // max requests per minute
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  
  entry.count++;
  return true;
}

// Helper function to verify authentication server-side
async function requireAuth(): Promise<{ userId: string } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return { error: "Unauthorized. Please sign in." };
    }
    return { userId: user.id };
  } catch {
    return { error: "Authentication check failed." };
  }
}

// Helper function to handle action execution with auth and error handling
async function handleAction<T_Input, T_Output>(
  input: T_Input,
  flow: (input: T_Input) => Promise<T_Output>,
  tool: string // stable name for activity logs (function names can be minified)
): Promise<{ success: true; data: T_Output } | { success: false; error: string }> {
  try {
    // Server-side authentication check
    const auth = await requireAuth();
    if ('error' in auth) {
      return { success: false as const, error: auth.error };
    }

    // Server-side rate limiting (keyed per user)
    const key = `${auth.userId}:action`;
    if (!checkRateLimit(key)) {
      return { success: false as const, error: "Rate limit exceeded. Please wait a moment and try again." };
    }

    // The plan decides the model (Free: Flash-Lite, Pro/Max: Claude Haiku 5.5), then the monthly limit applies
    const model = resolveModel(await getUserTier(auth.userId), (input as { model?: string }).model);
    (input as { model?: string }).model = model;
    const usageError = await checkUsage(auth.userId, model);
    if (usageError) {
      return { success: false as const, error: usageError };
    }

    // The teacher's class instructions reach every AI call made for this request
    const classInstructions = await classInstructionsFor(auth.userId);
    let result = await requestContext.run({ classInstructions }, () => flow(input));
    // Safety net: a worried message always gets the crisis lines, even if the AI left them out
    if (detectConcern(promptFrom(input as Record<string, unknown>))) result = addCrisisLinesToResult(result);

    const totalTokens = (result as { totalTokens?: number })?.totalTokens ?? 0;
    await Promise.all([
      recordUsage(auth.userId, model, totalTokens).catch((e) => console.error("Failed to record token usage:", e)),
      // Lets the student's teacher see what they asked (only while enrolled in a class)
      logInteraction(auth.userId, tool, input, result, model),
    ]);

    return { success: true, data: result };
  } catch (error) {
    console.error(`AI action failed (${tool}):`, error);
    if (error instanceof UserFacingError) return { success: false as const, error: error.message };
    return { success: false as const, error: "An error occurred while processing your request." };
  }
}

const modelSchema = z.enum(['gemma3', 'flash', 'pro', 'haiku'] as [SupportedModel, ...SupportedModel[]]).optional();

// Schema for getExplanationAction
const ExplanationActionInputSchema = z.object({
  concept: z.string(),
  model: modelSchema,
  careerField: z.string().optional(),
  conversationHistory: z.array(z.object({ role: z.enum(['user', 'ai']), content: z.string() })).optional(),
  mode: z.enum(['help', 'research']).optional(),
});
export async function getExplanationAction(input: GenerateExplanationInput) {
  const parsedInput = ExplanationActionInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return { success: false as const, error: "Invalid input." };
  }
  // Don't trust the browser: if the student's class has Research Mode off, answer in Help Mode
  if (parsedInput.data.mode === 'research') {
    const auth = await requireAuth();
    if ('userId' in auth && !(await isResearchModeAllowed(auth.userId))) parsedInput.data.mode = 'help';
  }
  return handleAction(await withLessonMaterial(parsedInput.data), generateExplanation, "generateExplanation");
}

/** Adds the student's class lesson material to a request (on the server only). */
async function withLessonMaterial<T extends object>(input: T): Promise<T & { lessonMaterial?: string }> {
  const auth = await requireAuth();
  if ('error' in auth) return input;
  const material = await lessonMaterialFor(auth.userId);
  return material ? { ...input, lessonMaterial: material } : input;
}

// Research Mode is allowed only if every class the student is in has it turned on (it starts off).
// Students who aren't in a class can use it.
async function isResearchModeAllowed(userId: string): Promise<boolean> {
  const { data } = await getAdminClient()
    .from("enrollments")
    .select("classes(settings)")
    .eq("student_id", userId);
  return !(data ?? []).some((row) => {
    const cls = Array.isArray(row.classes) ? row.classes[0] : row.classes;
    return (cls as { settings?: { allow_research_mode?: boolean } } | null)?.settings?.allow_research_mode !== true;
  });
}

// Schema for getHomeworkHintsAction
const HomeworkHintsActionInputSchema = z.object({
  problem: z.string(),
  subject: z.string(),
  gradeLevel: z.string(),
  model: modelSchema,
});
export async function getHomeworkHintsAction(input: ProvideHomeworkHintsInput) {
    const parsedInput = HomeworkHintsActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
      return { success: false as const, error: "Invalid input." };
    }
  return handleAction(await withLessonMaterial(parsedInput.data), provideHomeworkHints, "provideHomeworkHints");
}

// Schema for getSummaryAction
const SummaryActionInputSchema = z.object({
  text: z.string(),
  model: modelSchema,
});
export async function getSummaryAction(input: SummarizeTextInput) {
    const parsedInput = SummaryActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
  return handleAction(parsedInput.data, summarizeText, "summarizeText");
}

// Schema for getHomeworkScanAction
const HomeworkScanActionInputSchema = z.object({
    photoDataUri: z.string(),
    question: z.string(),
    subject: z.string(),
    gradeLevel: z.string(),
    model: modelSchema,
});
export async function getHomeworkScanAction(input: ScanHomeworkInput) {
    const parsedInput = HomeworkScanActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, scanHomework, "scanHomework");
}

// Schema for getQuizAction
const QuizActionInputSchema = z.object({
    topic: z.string(),
    subject: z.string(),
    gradeLevel: z.string(),
    numQuestions: z.number(),
    model: modelSchema,
});
export async function getQuizAction(input: GenerateQuizInput) {
    const parsedInput = QuizActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(await withLessonMaterial(parsedInput.data), generateQuiz, "generateQuiz");
}

// Schema for getQuizFromScanAction
const QuizFromScanActionInputSchema = z.object({
    photoDataUri: z.string(),
    subject: z.string(),
    gradeLevel: z.string(),
    numQuestions: z.number(),
    model: modelSchema,
});
export async function getQuizFromScanAction(input: GenerateQuizFromScanInput) {
    const parsedInput = QuizFromScanActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, generateQuizFromScan, "generateQuizFromScan");
}


// Schema for getBibleVerseAction
const BibleVerseActionInputSchema = z.object({
    topic: z.string().optional(),
    model: modelSchema,
});
export async function getBibleVerseAction(input: GetBibleVerseInput) {
    const parsedInput = BibleVerseActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, getBibleVerse, "getBibleVerse");
}


// Schema for getFlashcardsAction
const FlashcardsActionInputSchema = z.object({
    topic: z.string(),
    subject: z.string(),
    gradeLevel: z.string(),
    numFlashcards: z.number(),
    model: modelSchema,
});
export async function getFlashcardsAction(input: GenerateFlashcardsInput) {
    const parsedInput = FlashcardsActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, generateFlashcards, "generateFlashcards");
}

// Schema for getFriendlyAdviceAction
const FriendlyAdviceActionInputSchema = z.object({
    question: z.string(),
    model: modelSchema,
});
export async function getFriendlyAdviceAction(input: GetFriendlyAdviceInput) {
    const parsedInput = FriendlyAdviceActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, getFriendlyAdvice, "getFriendlyAdvice");
}

// Schema for generateMiniAppAction
const MiniAppActionInputSchema = z.object({
    description: z.string(),
    model: modelSchema,
    allowLLM: z.boolean(),
});
export async function generateMiniAppAction(input: GenerateMiniAppInput) {
    const parsedInput = MiniAppActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, generateMiniApp, "generateMiniApp");
}

// Schema for interactWithMiniAppAction
const ConversationTurnSchema = z.object({
  role: z.enum(['user', 'app']),
  content: z.string(),
});
const InteractActionInputSchema = z.object({
    appDescription: z.string(),
    conversationHistory: z.array(ConversationTurnSchema),
    userInput: z.string(),
    model: modelSchema,
    allowLLM: z.boolean(),
});
export async function interactWithMiniAppAction(input: InteractWithMiniAppInput) {
    const parsedInput = InteractActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, interactWithMiniApp, "interactWithMiniApp");
}

// Schema for runToolAction
const RunToolActionInputSchema = z.object({
    toolName: z.string(),
    toolDescription: z.string(),
    userInput: z.string(),
    model: modelSchema,
});
export async function runToolAction(input: RunToolInput) {
    const parsedInput = RunToolActionInputSchema.safeParse(input);
    if (!parsedInput.success) {
        return { success: false as const, error: "Invalid input." };
    }
    return handleAction(parsedInput.data, runTool, "runTool");
}

// --- Web Tutor ---

// SSRF protection: block internal/private IP ranges and dangerous URLs
/** True for loopback, private, link-local, carrier-grade NAT and other non-public addresses. */
function isPrivateAddress(address: string): boolean {
  const a = address.toLowerCase().replace(/^\[|\]$/g, '');
  if (a.includes(':')) {
    // IPv4-mapped IPv6 (::ffff:10.0.0.1) is checked as IPv4
    const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return a === '::' || a === '::1' || a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80') || a.startsWith('fec0');
  }
  const p = a.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  return p[0] === 0 || p[0] === 10 || p[0] === 127
    || (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    || (p[0] === 169 && p[1] === 254)
    || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
    || (p[0] === 192 && p[1] === 168)
    || (p[0] === 198 && (p[1] === 18 || p[1] === 19))
    || p[0] >= 224;
}

/**
 * Only public http(s) sites: the host name is looked up and every address it points to must be
 * public, so a name that resolves to a private or cloud-metadata address is refused too.
 */
async function isUrlSafe(urlString: string): Promise<boolean> {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.internal') || hostname.endsWith('.local')) return false;
    if (/^[\d.]+$/.test(hostname) || hostname.includes(':')) return !isPrivateAddress(hostname);
    const { lookup } = await import('node:dns/promises');
    const addresses = await lookup(hostname, { all: true });
    return addresses.length > 0 && addresses.every((x) => !isPrivateAddress(x.address));
  } catch {
    return false;
  }
}

const MAX_REDIRECTS = 3;

/**
 * The page's text, or null when the site can't be read (many sites block automated readers,
 * e.g. with 403 Forbidden). Throws only for addresses that aren't allowed at all.
 */
async function fetchPageContent(url: string): Promise<string | null> {
  let current = url;
  let response: Response | null = null;
  // Redirects are followed by hand so every hop is checked (http -> https, wiki -> mobile, ...)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!(await isUrlSafe(current))) {
      throw new Error(hop === 0 ? "This URL is not allowed. Please use a public website URL." : "Redirect target is not allowed.");
    }
    try {
      response = await fetch(current, {
        headers: { 'User-Agent': 'StudyChalk/1.0 (Educational Bot)' },
        signal: AbortSignal.timeout(10000),
        redirect: 'manual',
      });
    } catch {
      return null;
    }
    const location = response.status >= 300 && response.status < 400 ? response.headers.get('location') : null;
    if (!location) break;
    current = new URL(location, current).toString();
    response = null;
  }

  if (!response || !response.ok) return null;
  const html = await response.text().catch(() => null);
  if (html === null) return null;
  // Strip HTML tags, scripts, styles and extract text
  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
  // Limit content length to prevent excessive token usage
  return text.slice(0, 50000);
}

const WebTutorActionInputSchema = z.object({
  url: z.string().url().max(2000),
  question: z.string().min(1).max(2000),
  conversationHistory: z.array(z.object({ role: z.enum(['user', 'ai']), content: z.string().max(8000) })).max(50).optional(),
  model: modelSchema,
});
export async function webTutorAction(input: { url: string; question: string; conversationHistory?: { role: 'user' | 'ai'; content: string }[]; model?: SupportedModel }) {
  const parsedInput = WebTutorActionInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return { success: false as const, error: "Invalid input. Please provide a valid URL and question." };
  }

  // Auth check
  const auth = await requireAuth();
  if ('error' in auth) {
    return { success: false as const, error: auth.error };
  }

  const key = `${auth.userId}:webTutor`;
  if (!checkRateLimit(key)) {
    return { success: false as const, error: "Rate limit exceeded. Please wait a moment and try again." };
  }

  const model = resolveModel(await getUserTier(auth.userId), parsedInput.data.model);
  const usageError = await checkUsage(auth.userId, model);
  if (usageError) {
    return { success: false as const, error: usageError };
  }

  try {
    const pageContent = await fetchPageContent(parsedInput.data.url);
    const result = await webTutor({
      url: parsedInput.data.url,
      // Empty when the site blocks reading; the tutor then says so and answers from general knowledge
      pageContent: pageContent ?? "",
      question: parsedInput.data.question,
      conversationHistory: parsedInput.data.conversationHistory,
      model,
    });
    await Promise.all([
      recordUsage(auth.userId, model, result.totalTokens ?? 0).catch((e) => console.error("Failed to record token usage:", e)),
      logInteraction(auth.userId, "webTutor", parsedInput.data, result, model),
    ]);
    return { success: true as const, data: result };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An error occurred.";
    return { success: false as const, error: errorMessage };
  }
}



// Saves a finished Quiz Generator quiz so it shows on Progress and in the teacher's Work tab
const QuizResultSchema = z.object({
  topic: z.string().max(300),
  subject: z.string().max(100),
  gradeLevel: z.string().max(100),
  answers: z.array(z.object({
    question: z.string().max(2000),
    answer: z.string().max(1000),
    correct_answer: z.string().max(1000),
  })).min(1).max(50),
});
export async function saveQuizResultAction(input: z.infer<typeof QuizResultSchema>) {
  const parsed = QuizResultSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid quiz result." };
  const auth = await requireAuth();
  if ('error' in auth) return { success: false as const, error: auth.error };

  const answers = parsed.data.answers.map((a) => ({ ...a, correct: a.answer === a.correct_answer }));
  // Uses the student's own login, so the quiz_results rule (only your own rows) applies
  const supabase = await createClient();
  const { error } = await supabase.from("quiz_results").insert({
    user_id: auth.userId,
    topic: parsed.data.topic,
    subject: parsed.data.subject,
    grade_level: parsed.data.gradeLevel,
    score: answers.filter((a) => a.correct).length,
    total: answers.length,
    answers,
  });
  if (error) {
    console.error("Saving quiz result failed:", error);
    return { success: false as const, error: "Your score couldn't be saved." };
  }
  return { success: true as const };
}


// The student's mentor answers a question about the textbook page they're on. The lesson is
// loaded on the server (the browser only says which skill), so the mentor can't be fed other text.
const MentorChatActionSchema = z.object({
  skillId: z.string().max(100),
  mentorId: z.string(),
  question: z.string().min(1).max(1000),
  pageText: z.string().max(3000).optional(),
  conversationHistory: z.array(z.object({ role: z.enum(['user', 'ai']), content: z.string().max(2000) })).max(12).optional(),
  model: modelSchema,
});
export async function askMentorAction(input: z.infer<typeof MentorChatActionSchema>) {
  const parsed = MentorChatActionSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input." };
  const skill = getSkill(parsed.data.skillId);
  if (!skill) return { success: false as const, error: "That lesson wasn't found." };
  const mentor = MENTORS_BY_ID[isMentorId(parsed.data.mentorId) ? parsed.data.mentorId : "rivera"];

  const auth = await requireAuth();
  if ('error' in auth) return { success: false as const, error: auth.error };
  if (!(await canOpenMathTextbook(auth.userId))) return { success: false as const, error: textbookPlanMessage(false) };
  const admin = getAdminClient();
  const [{ data: lesson }, { data: profile }] = await Promise.all([
    admin.from("quest_lessons").select("content, status").eq("skill_id", skill.id).maybeSingle(),
    admin.from("profiles").select("grade_level").eq("id", auth.userId).maybeSingle(),
  ]);
  const book = await prewrittenLesson(skill.id);
  if (lesson?.status === "hidden" || (!book && lesson?.status !== "approved")) return { success: false as const, error: "This lesson isn't ready yet." };

  return handleAction({
    question: parsed.data.question,
    mentorName: mentor.name,
    mentorAbout: mentor.about,
    mentorVoice: mentor.voice,
    skillName: skill.name,
    gradeLevel: profile?.grade_level ?? undefined,
    lessonText: book ? bookAsText(book) : lessonAsText(lesson!.content as LessonContent),
    pageText: parsed.data.pageText,
    conversationHistory: parsed.data.conversationHistory,
    model: parsed.data.model,
  }, mentorChat, "mentorChat");
}

function lessonAsText(l: LessonContent): string {
  return [
    l.title, l.why,
    l.vocabulary.map((v) => `${v.term}: ${v.meaning}`).join("\n"),
    ...l.explain,
    ...l.examples.map((e, i) => `Example ${i + 1}: ${e.problem}\n${e.steps.map((s, j) => `${j + 1}. ${s}`).join("\n")}\nAnswer: ${e.answer}`),
    `Watch out: ${l.watch_out}`,
    `Your turn (don't give this answer away): ${l.check.question}`,
  ].filter(Boolean).join("\n\n").slice(0, 8000);
}
