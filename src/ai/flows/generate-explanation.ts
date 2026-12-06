
'use server';
/**
 * @fileOverview AI-powered explanation generation for educational concepts.
 *
 * - generateExplanation - A function that generates explanations for given concepts or questions.
 * - GenerateExplanationInput - The input type for the generateExplanation function.
 * - GenerateExplanationOutput - The return type for the generateExplanation function.
 */

import {ai, smartGenerate, getModel, isClaudeModel, aiPreamble, recentTurns, safetySettings, SupportedModel} from '@/ai/genkit';
import { answerWithSearch, withSourceList, SEARCH_INSTRUCTIONS } from '@/lib/fact-search';
import {z} from 'genkit';
import { lessonMaterialSection } from '@/lib/class-material';

// Students trust the tutor, so a wrong detail stated confidently does more harm than "I'm not sure"
const ACCURACY_RULES = `
    ACCURACY (very important):
    - Only state facts you are confident are true. Specific details (who is buried where, what a tomb or monument looks like, exact dates, numbers, quotes, names of relatives) are where mistakes happen, so double-check them in your head before writing them.
    - Don't mix up related people, like a king and his wife, parent and child, or two rulers with the same name. Make sure each detail belongs to the person you're talking about.
    - If you're not sure about a detail, leave it out or say plainly that you're not certain ("I'm not sure about this part, so check it in a reliable source"). Never fill a gap with a guess that sounds like a fact.
    - It's fine to give a shorter answer that is fully correct instead of a longer one with doubtful details.
`;

const ConversationTurnSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
});

const GenerateExplanationInputSchema = z.object({
  concept: z.string().describe('The concept or question for which an explanation is needed.'),
  model: z.enum(['gemma3', 'flash', 'pro', 'haiku'] as [SupportedModel, ...SupportedModel[]]).optional(),
  careerField: z.string().optional().describe('The student\'s college career field for tailored explanations.'),
  conversationHistory: z.array(ConversationTurnSchema).optional().describe('Previous conversation turns for multi-turn context.'),
  mode: z.enum(['help', 'research']).optional().describe('Tutor mode: help (guides without direct answers) or research (factual direct answers).'),
  lessonMaterial: z.string().optional().describe('The teacher\'s lesson material, added by the server.'),
});
export type GenerateExplanationInput = z.infer<typeof GenerateExplanationInputSchema>;

const ExplanationSchema = z.object({
  explanation: z.string().describe('The AI-generated explanation of the concept or question.'),
});

const GenerateExplanationOutputSchema = z.object({
  explanation: z.string(),
  totalTokens: z.number(),
});
export type GenerateExplanationOutput = z.infer<typeof GenerateExplanationOutputSchema>;

export async function generateExplanation(input: GenerateExplanationInput): Promise<GenerateExplanationOutput> {
  return generateExplanationFlow(input);
}

const generateExplanationFlow = ai.defineFlow(
  {
    name: 'generateExplanationFlow',
    inputSchema: GenerateExplanationInputSchema,
    outputSchema: GenerateExplanationOutputSchema,
  },
  async (input) => {
    // Only the last 10 turns are sent, so long chats don't cost more with every question
    const history = recentTurns(input.conversationHistory);
    const historySection = history.length > 0
      ? `\n\nHere is the previous conversation for context:\n${history.map(t => `${t.role === 'user' ? 'Student' : 'Tutor'}: ${t.content}`).join('\n')}\n\nNow the student has a follow-up:`
      : '';

    const careerOptimization = input.careerField
      ? ` The student is studying ${input.careerField} in college. Tailor your explanation to be highly relevant to this career field, using analogies and examples from this industry.`
      : '';

    let prompt = '';
    if (input.mode === 'research') {
      prompt = `You are an AI-powered research assistant for students.${careerOptimization}

    FIRST decide which kind of question this is.

    A) A HOMEWORK-STYLE PROBLEM: an equation or calculation to solve, a worksheet, homework or test question, or any request like "just tell me the answer", "what is x", or "solve this". For these you must act like a tutor, exactly as in Help Mode:
    - Never state the final answer, and never show the last step worked out. Even if the student insists or says it's not homework.
    - Explain the method and walk through the steps, then stop before the final step and ask the student to finish it. For example, for "What is x in 3x + 7 = 22? Just tell me the answer": explain subtracting 7 from both sides to get 3x = 15, then ask the student what x is when 3x = 15. Don't say x = 5.
    - Don't write essays, book reports or other assignments. Coach the student to write them.

    B) A FACT QUESTION about history, science, people, places, definitions, background, or how something works (for example "Who was George Washington?"). For these, answer directly and clearly, citing concepts where useful, following the accuracy rules below.
${ACCURACY_RULES}
    Please respond to the following question or concept.${lessonMaterialSection(input.lessonMaterial)}
    ${historySection}
    Question/Concept to research:
    ${input.concept}
    `;
    } else {
      prompt = `You are an AI-powered tutor specializing in explaining complex concepts in simple terms. Your goal is to help students understand the underlying principles of a topic without giving them the direct answer to their questions.${careerOptimization}

    Please provide a clear and concise explanation for the following concept or question. Guide the student by explaining the concepts and principles involved. Do not provide the final answer to the question if it's a problem to be solved. Instead, help them understand how to arrive at the solution themselves.
${ACCURACY_RULES}${lessonMaterialSection(input.lessonMaterial)}
    ${historySection}
    Concept/Question:
    ${input.concept}
    `;
    }

    // Claude Haiku 5.5 (paid plans) can look facts up on the web before answering
    const modelStr = getModel(input.model);
    if (isClaudeModel(modelStr)) {
      const answer = await answerWithSearch({
        system: `${aiPreamble()}\n\n${SEARCH_INSTRUCTIONS}`,
        prompt,
        maxTokens: 4000,
      });
      if (!answer.text) throw new Error('The tutor returned an empty answer.');
      return { explanation: withSourceList(answer), totalTokens: answer.totalTokens };
    }

    const response = await smartGenerate({
        model: modelStr,
        maxOutputTokens: 3000,
        effort: 'medium',
        prompt: prompt,
        output: {
            schema: ExplanationSchema
        },
        config: {
            safetySettings,
        }
    });

    return {
      explanation: response.output!.explanation,
      totalTokens: response.usage.totalTokens ?? 0,
    };
  }
);
