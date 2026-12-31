import type { Metadata } from 'next';
import { AiUsageScreen } from './_components/ai-usage-screen';

export const metadata: Metadata = { title: 'Métriques IA' };

export default function AiUsagePage() {
  return <AiUsageScreen />;
}
