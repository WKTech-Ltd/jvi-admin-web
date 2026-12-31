import type { Metadata } from 'next';
import { HealthScreen } from './_components/health-screen';

export const metadata: Metadata = { title: 'Santé du service' };

export default function HealthPage() {
  return <HealthScreen />;
}
