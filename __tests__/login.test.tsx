import * as webauthn from '@simplewebauthn/browser';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Activity } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import LoginPage from '@/app/connexion/page';
import type { AdminRole } from '@/lib/api-types';
import { getAdmin, logOut } from '@/lib/session';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@simplewebauthn/browser', async (original) => ({
  ...(await original<typeof webauthn>()),
  startAuthentication: vi.fn(),
}));
const startAuthentication = vi.mocked(webauthn.startAuthentication);

const EMAIL = 'awa@exemple.fr';
const PASSWORD = 'un-mot-de-passe-long';
const REFUSED =
  'Connexion refusée. Vérifiez votre adresse et votre mot de passe.';
const RESTART =
  'La vérification de la passkey a été refusée ou a trop attendu. Recommencez avec votre mot de passe.';
const TOO_MANY = "Trop d'essais. Patientez 15 minutes avant de réessayer.";

type Reply = { status: number; body?: object } | 'coupe';
/** Réponses de l'API, dans l'ordre des appels. */
let replies: Reply[];
let calls: { path: string; body: unknown }[];

const options = { challenge: 'defi', rpId: 'localhost' };
const challenge: Reply = {
  status: 200,
  body: { challengeId: 'd1', options },
};
const opened = (role: AdminRole): Reply => ({
  status: 200,
  body: {
    accessToken: 'acces',
    refreshToken: 'renouvellement',
    admin: { id: 'a1', email: EMAIL, name: 'Awa', role },
  },
});
const credential = {
  id: 'passkey-1',
} as webauthn.AuthenticationResponseJSON;
/** Ce que lance le navigateur quand l'admin ferme la fenêtre de la passkey. */
const cancelled = Object.assign(new Error('The operation was not allowed.'), {
  name: 'NotAllowedError',
});

const email = () => screen.getByLabelText<HTMLInputElement>('Adresse e-mail');
const password = () => screen.getByLabelText<HTMLInputElement>('Mot de passe');
const passkeyButton = () =>
  screen.findByRole('button', { name: 'Utiliser ma passkey' });
const alertText = async () => (await screen.findByRole('alert')).textContent;

function sendPassword() {
  fireEvent.change(email(), { target: { value: EMAIL } });
  fireEvent.change(password(), { target: { value: PASSWORD } });
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
}
const usePasskey = async () => fireEvent.click(await passkeyButton());

beforeEach(() => {
  replies = [];
  calls = [];
  // jsdom n'a pas de passkeys.
  vi.stubGlobal('PublicKeyCredential', class {});
  vi.stubGlobal('fetch', async (url: string, request: RequestInit) => {
    calls.push({
      path: new URL(url).pathname,
      body: JSON.parse(String(request.body)),
    });
    const reply = replies.shift();
    if (!reply || reply === 'coupe') throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify(reply.body ?? {}), {
      status: reply.status,
    });
  });
  startAuthentication.mockResolvedValue(credential);
});

afterEach(async () => {
  cleanup();
  replies = [{ status: 200 }];
  await logOut();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

test.each<[AdminRole, string]>([
  ['operations', '/sante'],
  ['privacy', '/confidentialite'],
  ['access_manager', '/administrateurs'],
])('mot de passe puis passkey : %s arrive sur %s', async (role, path) => {
  replies = [challenge, opened(role)];
  const { container } = render(<LoginPage />);
  sendPassword();
  await usePasskey();
  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledExactlyOnceWith(path),
  );

  expect(calls).toEqual([
    {
      path: '/v1/admin/auth/login/password',
      body: { email: EMAIL, password: PASSWORD },
    },
    {
      path: '/v1/admin/auth/login/webauthn',
      body: { email: EMAIL, challengeId: 'd1', credential },
    },
  ]);
  expect(startAuthentication).toHaveBeenCalledExactlyOnceWith({
    optionsJSON: options,
  });
  expect(getAdmin()?.role).toBe(role);
  expect(container.querySelector('input')).toBeNull();
});

test('la passkey attend un clic, et le mot de passe a quitté la page', async () => {
  replies = [challenge];
  const { container } = render(<LoginPage />);
  sendPassword();
  await passkeyButton();
  expect(startAuthentication).not.toHaveBeenCalled();
  expect(container.querySelector('input')).toBeNull();
  expect(getAdmin()).toBeNull();
});

test('le mot de passe doit faire de 12 à 128 caractères', () => {
  render(<LoginPage />);
  expect([password().minLength, password().maxLength]).toEqual([12, 128]);
});

test('un refus reste neutre, garde l’adresse et vide le mot de passe', async () => {
  replies = [{ status: 401, body: { message: 'Compte suspendu' } }];
  render(<LoginPage />);
  sendPassword();
  expect(await alertText()).toBe(REFUSED);
  expect(email().value).toBe(EMAIL);
  expect(password().value).toBe('');
});

test('une passkey annulée se redemande sans retaper le mot de passe', async () => {
  replies = [challenge, opened('privacy')];
  startAuthentication.mockRejectedValueOnce(cancelled);
  render(<LoginPage />);
  sendPassword();
  await usePasskey();
  expect(await alertText()).toMatch(/^La passkey n'a pas été confirmée/);
  expect(calls).toHaveLength(1);

  await usePasskey();
  await waitFor(() => expect(router.replace).toHaveBeenCalledOnce());
});

test('une coupure à la deuxième étape laisse réessayer', async () => {
  replies = [challenge, 'coupe', opened('privacy')];
  render(<LoginPage />);
  sendPassword();
  await usePasskey();
  expect(await alertText()).toMatch(/^Connexion au serveur impossible/);

  await usePasskey();
  await waitFor(() => expect(router.replace).toHaveBeenCalledOnce());
});

test('un défi expiré ramène au mot de passe, avec la raison', async () => {
  replies = [challenge, { status: 401 }, challenge];
  render(<LoginPage />);
  sendPassword();
  await usePasskey();
  expect(await alertText()).toBe(RESTART);
  expect(password().value).toBe('');
  expect(getAdmin()).toBeNull();

  sendPassword();
  await passkeyButton();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('trop d’essais : la même consigne aux deux étapes', async () => {
  replies = [{ status: 429 }, challenge, { status: 429 }];
  render(<LoginPage />);
  sendPassword();
  expect(await alertText()).toBe(TOO_MANY);

  sendPassword();
  await usePasskey();
  expect(await alertText()).toBe(TOO_MANY);
  expect(password()).toBeDefined();
});

test('une erreur du navigateur ne s’affiche jamais en anglais', async () => {
  replies = [challenge];
  startAuthentication.mockRejectedValueOnce(new Error('Invalid domain'));
  render(<LoginPage />);
  sendPassword();
  await usePasskey();
  expect(await alertText()).toBe(
    "La passkey n'a pas pu être utilisée. Réessayez.",
  );
});

test('sans passkey dans le navigateur, aucun mot de passe n’est demandé', () => {
  vi.stubGlobal('PublicKeyCredential', undefined);
  render(<LoginPage />);
  expect(screen.getByRole('alert').textContent).toMatch(
    /^Ce navigateur ne permet pas d'utiliser une passkey/,
  );
  expect(screen.queryByLabelText('Mot de passe')).toBeNull();
});

test('changer de compte ramène à la première étape', async () => {
  replies = [challenge];
  render(<LoginPage />);
  sendPassword();
  await passkeyButton();
  fireEvent.click(
    screen.getByRole('button', { name: 'Utiliser un autre compte' }),
  );
  expect(email().value).toBe('');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('quitter la page efface la saisie et l’étape en cours', async () => {
  replies = [challenge];
  const route = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <LoginPage />
    </Activity>
  );
  const { rerender } = render(route('visible'));
  fireEvent.change(password(), { target: { value: PASSWORD } });
  rerender(route('hidden'));
  expect(password().value).toBe('');

  rerender(route('visible'));
  sendPassword();
  await passkeyButton();
  await act(async () => rerender(route('hidden')));
  rerender(route('visible'));
  expect(password().value).toBe('');
});

test('la page mène à l’activation d’un compte invité', () => {
  render(<LoginPage />);
  expect(
    screen
      .getByRole('link', { name: 'Activer mon compte' })
      .getAttribute('href'),
  ).toBe('/invitation');
});
