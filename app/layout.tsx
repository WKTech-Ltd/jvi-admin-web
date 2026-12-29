import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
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

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
