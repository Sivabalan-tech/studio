'use server';

/**
 * @fileOverview AI flow for refining translated text, improving accuracy by considering context and nuance, correcting grammar, and suggesting alternative phrasings.
 *
 * - improveTranslationAccuracy - A function that handles the text refinement process.
 * - ImproveTranslationAccuracyInput - The input type for the improveTranslationAccuracy function.
 * - ImproveTranslationAccuracyOutput - The return type for the improveTranslationAccuracy function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ImproveTranslationAccuracyInputSchema = z.object({
  text: z
    .string()
    .describe("The translated text that needs to be refined for accuracy, context, and grammar."),
});
export type ImproveTranslationAccuracyInput = z.infer<typeof ImproveTranslationAccuracyInputSchema>;

const ImproveTranslationAccuracyOutputSchema = z.object({
  refinedText: z.string().describe("The refined text with improved accuracy, context, and grammar."),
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
  prompt: `You are an AI assistant specialized in refining translated text to improve its accuracy, context, and grammar.

  Given the following translated text, please provide a refined version that takes into account the context and nuance of the original language. Correct any grammatical errors and suggest alternative phrasings where applicable to enhance clarity and naturalness.

  Translated Text: {{{text}}}

  Refined Text:`, // The response should be the refined text. `alternativePhrasings` can be in JSON if necessary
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
