import type { Metadata } from 'next';
import { AuditScreen } from './_components/audit-screen';

export const metadata: Metadata = { title: "Journal d'audit" };

export default function AuditPage() {
  return <AuditScreen />;
}
