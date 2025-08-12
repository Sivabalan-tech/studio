'use server';

/**
 * @fileOverview AI flow for translating text and refining it for accuracy, context, and grammar.
 *
 * - improveTranslationAccuracy - A function that handles the text translation and refinement process.
 * - ImproveTranslationAccuracyInput - The input type for the improveTranslationAccuracy function.
 * - ImproveTranslationAccuracyOutput - The return type for the improveTranslationAccuracy function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ImproveTranslationAccuracyInputSchema = z.object({
  text: z
    .string()
    .describe("The text in any language that needs to be translated and refined."),
  targetLanguage: z.string().describe("The language to translate the text into."),
});
export type ImproveTranslationAccuracyInput = z.infer<typeof ImproveTranslationAccuracyInputSchema>;

const ImproveTranslationAccuracyOutputSchema = z.object({
  refinedText: z.string().describe("The refined translation of the text."),
  alternativePhrasings: z.array(z.string()).describe("Suggested alternative phrasings for certain sections of the text.").optional(),
});
export type ImproveTranslationAccuracyOutput = z.infer<typeof ImproveTranslationAccuracyOutputSchema>;

export async function improveTranslationAccuracy(input: ImproveTranslationAccuracyInput): Promise<ImproveTranslationAccuracyOutput> {
  return improveTranslationAccuracyFlow(input);
}

const prompt = ai.definePrompt({
  name: 'improveTranslationAccuracyPrompt',
  input: {schema: ImproveTranslationAccuracyInputSchema},
  output: {schema: ImproveTranslationAccuracyOutputSchema},
  prompt: `You are an expert translator and AI assistant. Your task is to translate the given text into {{targetLanguage}}. After translating, refine the translated text to improve its accuracy, context, and grammar. Correct any grammatical errors and suggest alternative phrasings where applicable to enhance clarity and naturalness.

  Original Text: {{{text}}}

  Translate the text to {{targetLanguage}} and provide the most refined version.`,
});

const improveTranslationAccuracyFlow = ai.defineFlow(
  {
    name: 'improveTranslationAccuracyFlow',
    inputSchema: ImproveTranslationAccuracyInputSchema,
    outputSchema: ImproveTranslationAccuracyOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
