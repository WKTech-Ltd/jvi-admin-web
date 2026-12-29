import type { Metadata } from 'next';
import { UnderConstruction } from '@/components/under-construction';

export const metadata: Metadata = { title: 'Santé du service' };

export default function HealthPage() {
  return <UnderConstruction title="Santé du service" />;
}
