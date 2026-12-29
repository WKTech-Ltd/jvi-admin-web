import type { Metadata } from 'next';
import { InvitationForm } from './_components/invitation-form';

export const metadata: Metadata = { title: 'Invitation' };

export default function InvitationPage() {
  return <InvitationForm />;
}
