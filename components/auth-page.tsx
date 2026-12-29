import Link from 'next/link';
import type { ReactNode } from 'react';
import { AuthCover } from './auth-cover';

/** Cadre commun aux pages ouvertes sans session : connexion, invitation. */
export function AuthPage({
  title,
  tagline,
  link,
  children,
}: {
  title: string;
  /** Phrase sous le titre, suivie du nom de l'application. */
  tagline: string;
  link?: { question: string; label: string; href: string };
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1">
      <main className="flex flex-1 flex-col justify-center px-4 py-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
          <header>
            <h1 className="font-display text-auth-title">{title}</h1>
            <p className="font-display text-help">
              {tagline} <span className="text-primary">Griomino</span>
            </p>
          </header>
          {children}
          {link && (
            <p className="text-center font-display">
              {link.question}{' '}
              <Link href={link.href} className="font-bold underline">
                {link.label}
              </Link>
            </p>
          )}
        </div>
      </main>
      <AuthCover />
    </div>
  );
}
