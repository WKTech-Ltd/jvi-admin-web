import type { Metadata } from 'next';
import { PublishScreen } from './_components/publish-screen';

export const metadata: Metadata = { title: 'Publier une version' };

export default function PublishPolicyPage() {
  return <PublishScreen />;
}
