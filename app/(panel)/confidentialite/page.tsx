import type { Metadata } from 'next';
import { EncryptionSection } from './_components/encryption-section';
import { PolicySection } from './_components/policy-section';

export const metadata: Metadata = { title: 'Confidentialité' };

export default function PrivacyPage() {
  return (
    <div className="flex flex-col gap-10 p-6">
      <h1 className="text-page-title">Confidentialité</h1>
      <EncryptionSection />
      <PolicySection />
    </div>
  );
}
