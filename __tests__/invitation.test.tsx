import * as webauthn from '@simplewebauthn/browser';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Activity } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import InvitationPage from '@/app/invitation/page';
import { getAdmin } from '@/lib/session';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@simplewebauthn/browser', async (original) => ({
  ...(await original<typeof webauthn>()),
  startRegistration: vi.fn(),
}));
const startRegistration = vi.mocked(webauthn.startRegistration);

const EMAIL = 'awa@exemple.fr';
const CODE = 'code-recu-par-courriel';
const PASSWORD = 'un-mot-de-passe-long';

const CHECK = '/v1/admin/auth/enrollment/options';
const VERIFY = '/v1/admin/auth/enrollment/verify';
const SET_PASSWORD = '/v1/admin/auth/invitation/password';

type Reply = { status: number; body?: object } | 'coupe';
/** Réponses de l'API, dans l'ordre des appels. */
let replies: Reply[];
let calls: { url: string; path: string; body: unknown }[];

const request = (n: number) => ({
  challengeId: `d${n}`,
  options: { challenge: `defi-${n}` },
});
const creation = (n: number): Reply => ({ status: 201, body: request(n) });
/** Code bon, mais aucun mot de passe choisi : le cas de tout nouvel invité. */
const noPassword: Reply = {
  status: 403,
  body: { code: 'ADMIN_PASSWORD_REQUIRED', message: 'Choisissez…' },
};
const ok: Reply = { status: 200 };
const refused: Reply = { status: 401, body: { message: 'Code expiré' } };
const credential = { id: 'passkey-1' } as webauthn.RegistrationResponseJSON;
/** Ce que lance le navigateur quand l'admin ferme la fenêtre de la passkey. */
const cancelled = Object.assign(new Error('The operation was not allowed.'), {
  name: 'NotAllowedError',
});

const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' });
const click = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name }));
const title = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
const alertText = async () => (await screen.findByRole('alert')).textContent;
const paths = () => calls.map(({ path }) => path);

async function sendCode(code = CODE) {
  fireEvent.change(field('Adresse e-mail'), { target: { value: EMAIL } });
  fireEvent.change(field('Code'), { target: { value: code } });
  await click('Valider');
}
async function sendPassword(confirmation = PASSWORD) {
  await title('Choisissez votre mot de passe');
  fireEvent.change(field('Mot de passe'), { target: { value: PASSWORD } });
  fireEvent.change(field('Confirmation du mot de passe'), {
    target: { value: confirmation },
  });
  await click('Continuer');
}

beforeEach(() => {
  replies = [];
  calls = [];
  // jsdom n'a pas de passkeys.
  vi.stubGlobal('PublicKeyCredential', class {});
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({
      url,
      path: new URL(url).pathname,
      body: JSON.parse(String(init.body)),
    });
    const reply = replies.shift();
    if (!reply || reply === 'coupe') throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify(reply.body ?? {}), {
      status: reply.status,
    });
  });
  startRegistration.mockResolvedValue(credential);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

test('un invité active son compte puis arrive à la connexion, sans session', async () => {
  replies = [noPassword, ok, creation(2), ok];
  render(<InvitationPage />);
  await sendCode(`  ${CODE}\n`);
  await sendPassword();
  await click('Créer ma passkey');
  await title('Votre compte est activé');

  expect(calls.map(({ path, body }) => [path, body])).toEqual([
    [CHECK, { email: EMAIL, bootstrapToken: CODE }],
    [SET_PASSWORD, { email: EMAIL, invitationToken: CODE, password: PASSWORD }],
    [CHECK, { email: EMAIL, bootstrapToken: CODE }],
    [
      VERIFY,
      { email: EMAIL, bootstrapToken: CODE, challengeId: 'd2', credential },
    ],
  ]);
  expect(startRegistration).toHaveBeenCalledExactlyOnceWith({
    optionsJSON: request(2).options,
  });
  expect(getAdmin()).toBeNull();

  await click('Se connecter');
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/connexion');
});

test('le code ne passe jamais dans une adresse', async () => {
  replies = [noPassword, ok, creation(2), ok];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await click('Créer ma passkey');
  await title('Votre compte est activé');
  expect(calls.some(({ url }) => url.includes(CODE))).toBe(false);
  expect(location.href).not.toContain(CODE);
});

test('un code refusé s’explique et garde l’adresse', async () => {
  replies = [refused];
  render(<InvitationPage />);
  await sendCode();
  expect(await alertText()).toMatch(/^Adresse ou code refusé/);
  expect(field('Adresse e-mail').value).toBe(EMAIL);
  expect(field('Code').value).toBe('');
});

test('deux mots de passe différents ne partent pas et restent saisis', async () => {
  replies = [noPassword, ok];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword('un-autre-mot-de-passe');
  expect(
    screen.getByText('Les deux mots de passe sont différents.'),
  ).toBeDefined();
  expect(field('Mot de passe').value).toBe(PASSWORD);
  expect(paths()).toEqual([CHECK]);

  await sendPassword();
  await title('Créez votre passkey');
  expect(paths()).toEqual([CHECK, SET_PASSWORD]);
});

test('le mot de passe doit faire de 12 à 128 caractères', async () => {
  replies = [noPassword];
  render(<InvitationPage />);
  await sendCode();
  await title('Choisissez votre mot de passe');
  const { minLength, maxLength } = field('Mot de passe');
  expect([minLength, maxLength]).toEqual([12, 128]);
});

test('un code expiré au mot de passe ramène au début, avec l’adresse', async () => {
  replies = [noPassword, refused];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await title('Activez votre compte');
  expect(await alertText()).toMatch(/^Mot de passe non enregistré/);
  expect(field('Adresse e-mail').value).toBe(EMAIL);
  expect(field('Code').value).toBe('');
});

test('un code expiré à la passkey ramène au début, sans en créer', async () => {
  replies = [noPassword, ok, refused];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await click('Créer ma passkey');
  await title('Activez votre compte');
  expect(await alertText()).toMatch(/^Adresse ou code refusé/);
  expect(startRegistration).not.toHaveBeenCalled();
});

test('une passkey annulée se redemande sans nouvel appel ni mot de passe', async () => {
  replies = [noPassword, ok, creation(2), ok];
  startRegistration.mockRejectedValueOnce(cancelled);
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await click('Créer ma passkey');
  expect(await alertText()).toMatch(/^La passkey n'a pas été créée/);

  await click('Créer ma passkey');
  await title('Votre compte est activé');
  expect(paths()).toEqual([CHECK, SET_PASSWORD, CHECK, VERIFY]);
});

test('sans réponse à l’enregistrement, l’API est consultée avant toute autre passkey', async () => {
  // La première a été enregistrée : la remplacer bloquerait le compte.
  replies = [noPassword, ok, creation(2), 'coupe', refused];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await click('Créer ma passkey');
  expect(await alertText()).toMatch(/^Connexion au serveur impossible/);

  await click('Créer ma passkey');
  await title('Activez votre compte');
  expect(startRegistration).toHaveBeenCalledOnce();
  expect(await alertText()).toMatch(/connectez-vous si votre compte/);
});

test('trop d’essais à la passkey : l’étape est gardée', async () => {
  replies = [noPassword, ok, { status: 429 }];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await click('Créer ma passkey');
  expect(await alertText()).toMatch(/^Trop d'essais/);
  await title('Créez votre passkey');
});

test('sans mot de passe enregistré, rien ne propose de garder l’ancien', async () => {
  replies = [noPassword];
  render(<InvitationPage />);
  await sendCode();
  await title('Choisissez votre mot de passe');
  expect(screen.queryByRole('button', { name: /^Garder/ })).toBeNull();
});

test('un autre refus 403 ne vaut pas un code accepté', async () => {
  replies = [{ status: 403 }];
  render(<InvitationPage />);
  await sendCode();
  expect(await alertText()).toMatch(/^Vos droits/);
  await title('Activez votre compte');
});

test('mot de passe déjà choisi, ou premier admin : le garder mène à la passkey', async () => {
  replies = [creation(1), creation(2), ok];
  render(<InvitationPage />);
  await sendCode();
  await title('Vous avez déjà un mot de passe');
  // Rien à saisir : le premier admin ne peut pas en enregistrer un autre.
  expect(screen.queryByLabelText('Mot de passe')).toBeNull();
  expect(
    screen.getByText(/un mot de passe oublié ne peut pas être réinitialisé/),
  ).toBeDefined();

  await click('Garder ce mot de passe');
  await click('Créer ma passkey');
  await title('Votre compte est activé');
  expect(paths()).toEqual([CHECK, CHECK, VERIFY]);
});

test('un mot de passe oublié se remplace, et le choix reste réversible', async () => {
  replies = [creation(1), ok];
  render(<InvitationPage />);
  await sendCode();
  await click('En choisir un autre');
  await title('Choisissez votre mot de passe');
  await click('Garder mon mot de passe actuel');
  await title('Vous avez déjà un mot de passe');

  await click('En choisir un autre');
  await sendPassword();
  await title('Créez votre passkey');
  expect(paths()).toEqual([CHECK, SET_PASSWORD]);
});

test('l’admin est prévenu que sa passkey est unique', async () => {
  replies = [noPassword, ok];
  render(<InvitationPage />);
  await sendCode();
  await sendPassword();
  await title('Créez votre passkey');
  expect(screen.getByText(/ni remplacée ni récupérée/)).toBeDefined();
});

test('quitter la page efface le code, saisi ou accepté', async () => {
  replies = [noPassword];
  const route = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <InvitationPage />
    </Activity>
  );
  const { rerender } = render(route('visible'));
  fireEvent.change(field('Code'), { target: { value: CODE } });
  rerender(route('hidden'));
  expect(field('Code').value).toBe('');

  rerender(route('visible'));
  await sendCode();
  await title('Choisissez votre mot de passe');
  rerender(route('hidden'));
  rerender(route('visible'));
  await waitFor(() => expect(field('Code').value).toBe(''));
});

test('sans passkey dans le navigateur, aucun code n’est demandé', () => {
  vi.stubGlobal('PublicKeyCredential', undefined);
  render(<InvitationPage />);
  expect(screen.getByRole('alert').textContent).toMatch(
    /^Ce navigateur ne permet pas d'utiliser une passkey/,
  );
  expect(screen.queryByLabelText('Code')).toBeNull();
});
