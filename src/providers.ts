export type AIProvider = 'gemini' | 'openai' | 'groq' | 'grok' | 'anthropic';

export const PROVIDERS = [
  { id: 'gemini', name: 'Gemini (Google)' },
  { id: 'openai', name: 'GPT-4o (OpenAI)' },
  { id: 'groq', name: 'Llama 3 (Groq)' },
  { id: 'grok', name: 'Grok-2 (xAI)' },
  { id: 'anthropic', name: 'Claude 3.5 (Anthropic)' },
];
