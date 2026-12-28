
'use server';
/**
 * @fileOverview A Genkit flow for continuing interaction with a generated mini-app.
 *
 * - interactWithMiniApp - A function that handles the ongoing conversation within a mini-app.
 */

import {ai, smartGenerate, getModel, recentTurns, SupportedModel} from '@/ai/genkit';
import {z} from 'genkit';

const ConversationTurnSchema = z.object({
  role: z.enum(['user', 'app']),
  content: z.string(),
});

const InteractWithMiniAppInputSchema = z.object({
  appDescription: z.string().describe('The original description of the mini-app.'),
  conversationHistory: z.array(ConversationTurnSchema).describe('The history of the conversation so far.'),
  userInput: z.string().describe("The user's latest message."),
  model: z.enum(['gemma3', 'flash', 'pro', 'haiku'] as [SupportedModel, ...SupportedModel[]]).optional(),
  allowLLM: z.boolean().describe('Whether the mini-app is allowed to use other AI models as tools.'),
});
export type InteractWithMiniAppInput = z.infer<typeof InteractWithMiniAppInputSchema>;

const MiniAppResponseSchema = z.object({
  appResponse: z.string().describe("The mini-app's response to the user's input."),
});

const InteractWithMiniAppOutputSchema = z.object({
    appResponse: z.string(),
    totalTokens: z.number(),
});
export type InteractWithMiniAppOutput = z.infer<typeof InteractWithMiniAppOutputSchema>;

export async function interactWithMiniApp(input: InteractWithMiniAppInput): Promise<InteractWithMiniAppOutput> {
  return interactWithMiniAppFlow(input);
}

const interactWithMiniAppFlow = ai.defineFlow(
  {
    name: 'interactWithMiniAppFlow',
    inputSchema: InteractWithMiniAppInputSchema,
    outputSchema: InteractWithMiniAppOutputSchema,
  },
  async (input) => {
    const genericPersonality = `You are an AI that is running an interactive, text-based "mini-app" for a student. Your primary goal is to guide the student to discover concepts and solutions on their own.`;

    // Build the full prompt including conversation history context
    const historyText = recentTurns(input.conversationHistory)
      .map(turn => `${turn.role === 'user' ? 'Student' : 'App'}: ${turn.content}`)
      .join('\n');

    const prompt = `${genericPersonality}
    
    You are continuing a conversation within the mini-app. The original request for the app was: "${input.appDescription}"
    ${input.allowLLM ? `
If the student gives you a long text and asks for a summary, you may summarize it for them.` : ''}

    Your task is to generate the next response for the mini-app based on the conversation history and the student's latest input.

    **CRITICAL RULES:**
    1.  Stay in character. Be flexible and adapt your responses to the student's input to make the experience collaborative.
    2.  **DO NOT provide direct answers to problems.** Ask guiding questions, provide hints, and explain underlying principles.
    3.  Make the interaction engaging and educational.

    **Conversation History:**
    ${historyText}

    **Student's Latest Message:**
    ${input.userInput}
    `;

    // smartGenerate adds the shared student safety rules
    const response = await smartGenerate({
        model: getModel(input.model),
        prompt,
        maxOutputTokens: 2048,
        output: { schema: MiniAppResponseSchema },
    });

    return {
      // A reply that isn't in the expected format is still shown as plain text
      appResponse: response.output?.appResponse || response.text.trim() || "I had trouble processing that request. Please try again.",
      totalTokens: response.usage.totalTokens ?? 0,
    };
  }
);
