import type { Metadata } from 'next';
import { UnderConstruction } from '@/components/under-construction';

export const metadata: Metadata = { title: "Journal d'audit" };

export default function AuditPage() {
  return <UnderConstruction title="Journal d'audit" />;
}
