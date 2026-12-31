// @vitest-environment node
import { unstable_doesMiddlewareMatch as doesProxyMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { afterEach, expect, test, vi } from 'vitest';
import nextConfig from '@/next.config';
import { config, proxy } from '@/proxy';

const PAGE = 'http://localhost:5174/usage';

/** Les règles de la CSP, par nom. */
function policyOf(response: Response) {
  const header = response.headers.get('Content-Security-Policy') ?? '';
  return Object.fromEntries(
    header.split('; ').map((rule) => {
      const [name, ...sources] = rule.split(' ');
      return [name, sources];
    }),
  );
}

async function fixedHeaders() {
  const [{ source, headers }] = (await nextConfig.headers?.()) ?? [];
  expect(source).toBe('/:path*');
  return Object.fromEntries(headers.map(({ key, value }) => [key, value]));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

test("la CSP n'accepte que les scripts du site et les appels à l'API", () => {
  const policy = policyOf(proxy(new NextRequest(PAGE)));

  expect(policy['default-src']).toEqual(["'none'"]);
  expect(policy['script-src']).toEqual([
    "'self'",
    expect.stringMatching(/^'nonce-.{20,}'$/),
  ]);
  expect(policy['connect-src']).toEqual(["'self'", 'http://localhost:3000']);
  expect(policy['form-action']).toEqual(["'none'"]);
});

test("le panel refuse de s'afficher dans une autre page", () => {
  const policy = policyOf(proxy(new NextRequest(PAGE)));

  expect(policy['frame-ancestors']).toEqual(["'none'"]);
});

test('chaque requête a son nonce, le même pour Next.js et le navigateur', () => {
  const [first, second] = [PAGE, PAGE].map((url) =>
    proxy(new NextRequest(url)),
  );
  const header = first.headers.get('Content-Security-Policy');

  // Next.js range sous ce nom les en-têtes transmis à la page.
  expect(
    first.headers.get('x-middleware-request-content-security-policy'),
  ).toBe(header);
  expect(second.headers.get('Content-Security-Policy')).not.toBe(header);
});

test.each([
  ['/connexion', true],
  ['/confidentialite/publier', true],
  ['/page-inconnue', true],
  ['/_next/static/chunks/a.js', false],
])('la CSP est posée sur %s : %s', (url, expected) => {
  expect(doesProxyMatch({ config, nextConfig, url })).toBe(expected);
});

test('les autres en-têtes sont posés sur toutes les adresses', async () => {
  const headers = await fixedHeaders();

  expect(headers).toMatchObject({
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  expect(headers['Permissions-Policy'].split(', ')).toEqual([
    'publickey-credentials-get=(self)',
    'publickey-credentials-create=(self)',
    'camera=()',
    'microphone=()',
    'geolocation=()',
  ]);
});

test('le HTTPS est imposé en production, jamais en développement', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  expect((await fixedHeaders())['Strict-Transport-Security']).toBe(
    'max-age=31536000',
  );

  vi.stubEnv('NODE_ENV', 'development');
  expect(await fixedHeaders()).not.toHaveProperty('Strict-Transport-Security');
});

test('le code source du panel ne part pas en production', () => {
  expect(nextConfig.productionBrowserSourceMaps).toBeFalsy();
});
