import { type NextRequest, NextResponse } from 'next/server';
import { API_URL } from './lib/api-url';

const DEV = process.env.NODE_ENV === 'development';

/**
 * Tout est interdit, sauf ce qui est écrit ici. Un script écrit dans la page ne
 * s'exécute qu'avec le nonce, inconnu d'un attaquant : Next.js le pose sur les
 * siens. React a besoin d'`eval` et de styles libres en développement seulement.
 */
function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}'${DEV ? " 'unsafe-eval'" : ''}`,
    `style-src 'self'${DEV ? " 'unsafe-inline'" : ''}`,
    // L'attribut `style` de `next/image` : il n'exécute rien.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self'",
    "font-src 'self'",
    // `self` pour changer de page ; tout le reste va à l'API.
    `connect-src 'self' ${API_URL}`,
    "base-uri 'none'",
    // Les formulaires passent par React. Envoyé par le navigateur, un mot de
    // passe finirait dans l'adresse.
    "form-action 'none'",
    // Affiché dans une autre page, le panel pourrait faire cliquer à l'aveugle.
    "frame-ancestors 'none'",
  ].join('; ');
}

/** Un nonce par requête : la page doit donc être rendue à la demande. */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);

  // Next.js lit le nonce dans la requête, le navigateur dans la réponse.
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image).*)',
      // Un préchargement n'est pas une page : rien à protéger.
      missing: [{ type: 'header', key: 'next-router-prefetch' }],
    },
  ],
};
