import { z } from 'zod';

export const providerValues = [
  'gemini',
  'openai',
  'anthropic',
  'groq',
  'openrouter',
  'ollama_cloud',
  'ollama_local',
] as const;

export const apiFormatValues = [
  'OPENAI_COMPATIBLE',
  'GEMINI',
  'ANTHROPIC',
] as const;

const baseUrlSchema = z
  .string()
  .trim()
  .max(255, 'Base URL must be 255 characters or fewer')
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Base URL must be a valid http:// or https:// URL' },
  )
  .optional()
  .or(z.literal(''));

export function buildLlmFormSchema(
  mode: 'create' | 'edit',
  requiresApiKey: boolean,
) {
  return z.object({
    provider: z.enum(providerValues, {
      message: 'Provider is required',
    }),
    label: z
      .string()
      .trim()
      .max(100, 'Label must be 100 characters or fewer')
      .optional()
      .or(z.literal('')),
    model: z
      .string()
      .trim()
      .min(1, 'Model ID is required')
      .max(120, 'Model ID must be 120 characters or fewer'),
    apiKey: z
      .string()
      .trim()
      .max(512, 'API key must be 512 characters or fewer')
      .refine(
        (value) => {
          if (mode === 'create' && requiresApiKey) {
            return value.length >= 8;
          }
          if (value.length > 0) {
            return value.length >= 8;
          }
          return true;
        },
        {
          message: 'API key must be at least 8 characters',
        },
      ),
    baseUrl: baseUrlSchema,
    apiFormat: z.enum(apiFormatValues),
    isActive: z.boolean(),
  });
}

export interface LlmFormValues {
  provider: (typeof providerValues)[number];
  label?: string;
  model: string;
  apiKey: string;
  baseUrl?: string;
  apiFormat: (typeof apiFormatValues)[number];
  isActive: boolean;
}
