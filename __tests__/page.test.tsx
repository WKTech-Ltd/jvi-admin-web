import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import Home from '@/app/(panel)/page';
import type { AdminRole } from '@/lib/api-types';
import { logOut, openSession } from '@/lib/session';

const redirect = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ redirect }));

afterEach(async () => {
  cleanup();
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('{}')));
  await logOut();
  vi.unstubAllGlobals();
  redirect.mockClear();
});

test.each<[AdminRole, string]>([
  ['operations', '/sante'],
  ['privacy', '/confidentialite'],
  ['access_manager', '/administrateurs'],
])("l'accueil mène le rôle %s vers %s", (role, path) => {
  openSession({
    accessToken: 'acces',
    refreshToken: 'renouvellement',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role },
  });
  render(<Home />);
  expect(redirect).toHaveBeenCalledWith(path);
});
