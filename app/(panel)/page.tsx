'use client';

import { redirect } from 'next/navigation';
import { homePath } from '@/lib/screens';
import { useAdmin } from '@/lib/session';

/** L'accueil n'a pas de contenu : il mène au premier écran du rôle. */
export default function Home() {
  const admin = useAdmin();
  if (admin) redirect(homePath(admin.role));
  return null;
}
