import type { Metadata } from 'next';
import { AccountsScreen } from './_components/accounts-screen';

export const metadata: Metadata = { title: 'Administrateurs' };

export default function AccountsPage() {
  return <AccountsScreen />;
}
