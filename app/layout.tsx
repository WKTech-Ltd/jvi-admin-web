import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import { connection } from 'next/server';
import './globals.css';

// Inter pour l'interface, Manrope pour les boutons et les pages de connexion
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: { default: 'Griomino Admin', template: '%s · Griomino Admin' },
  description: "Interface d'administration de Griomino",
};

/** Accepte que la page attende le serveur, voir `RootLayout`. */
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // Une page fabriquée au build n'aurait pas le nonce de `proxy.ts` : le
  // navigateur refuserait ses scripts.
  await connection();
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
