import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { Activity, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SessionGuard } from '@/app/(panel)/_components/session-guard';
import LoginPage from '@/app/connexion/page';
import type { Session } from '@/lib/api-types';
import { callWithSession, logOut, openSession } from '@/lib/session';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/administrateurs',
}));

const awa: Session = {
  accessToken: 'acces-1',
  refreshToken: 'renouvellement-1',
  admin: {
    id: 'a1',
    email: 'a@exemple.fr',
    name: 'Awa',
    role: 'access_manager',
  },
};
const bio: Session = { ...awa, admin: { ...awa.admin, id: 'b2', name: 'Bio' } };

/** Une page du panel, avec une saisie gardée dans son état. */
function Page() {
  const [text, setText] = useState('');
  return (
    <input
      aria-label="Page du panel"
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
const panel = (
  <SessionGuard>
    <Page />
  </SessionGuard>
);
const page = () => screen.queryByLabelText<HTMLInputElement>('Page du panel');

/** L'API refuse la requête, puis le renouvellement : la session est finie. */
const endSession = () =>
  act(() => callWithSession('/v1/admin/accounts').catch(() => {}));

beforeEach(() => {
  // jsdom n'a pas de passkeys : sans elles, la connexion n'est pas proposée.
  vi.stubGlobal('PublicKeyCredential', class {});
  vi.stubGlobal('fetch', () =>
    Promise.resolve(
      new Response('{"code":"ADMIN_SESSION_REQUIRED"}', { status: 401 }),
    ),
  );
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  router.replace.mockClear();
});

test('sans session, la page est remplacée par la connexion', () => {
  render(panel);
  expect(page()).toBeNull();
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/connexion');
});

test('avec une session, la page s’affiche', () => {
  openSession(awa);
  render(panel);
  expect(page()).not.toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
});

test('le HTML envoyé par le serveur ne contient jamais la page', () => {
  openSession(awa);
  expect(renderToString(panel)).not.toContain('Page du panel');
});

test('une session terminée retire la page et l’explique à la connexion', async () => {
  openSession(awa);
  render(panel);
  await endSession();
  expect(page()).toBeNull();
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/connexion');

  render(<LoginPage />);
  expect(screen.getByRole('alert').textContent).toMatch(
    /^Votre session est terminée/,
  );
  act(() => openSession(awa));
  expect(screen.queryByRole('alert')).toBeNull();
});

test('une déconnexion voulue retire la page sans explication', async () => {
  openSession(awa);
  render(panel);
  // La session était déjà finie côté serveur : le renouvellement est refusé.
  await act(logOut);
  expect(page()).toBeNull();
  expect(router.replace).toHaveBeenCalledWith('/connexion');

  render(<LoginPage />);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('un autre admin ne retrouve pas la saisie du précédent', () => {
  openSession(awa);
  render(panel);
  fireEvent.change(page()!, { target: { value: 'brouillon' } });
  act(() => openSession(bio));
  expect(page()!.value).toBe('');
});

test('une page masquée par Next.js se réaffiche après la connexion', () => {
  const route = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>{panel}</Activity>
  );
  const { rerender } = render(route('visible'));
  rerender(route('hidden'));
  router.replace.mockClear();
  openSession(awa);
  rerender(route('visible'));
  expect(page()).not.toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
});
