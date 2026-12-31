import type { AiUsageRow } from '@/lib/api-types';

export const USAGES: Record<AiUsageRow['usage'], string> = {
  transcription: 'Transcription',
  extraction: 'Analyse des récits',
  restitution: 'Restitutions',
  bilan: 'Bilans',
  dialogue: 'Dialogue avec le passé',
  embeddings: 'Indexation des récits',
};

const SERVICES: Record<string, string> = {
  anthropic: 'Claude (Anthropic)',
  assemblyai: 'AssemblyAI',
  mistral: 'Mistral',
  groq: 'Groq',
  openai: 'OpenAI',
  deepgram: 'Deepgram',
};

/** Un service inconnu du panel garde le nom donné par l'API. */
export function serviceName(provider: string): string {
  return SERVICES[provider] ?? provider;
}
