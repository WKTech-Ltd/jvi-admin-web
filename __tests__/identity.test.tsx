import * as webauthn from '@simplewebauthn/browser';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { type FormEvent, useState, useTransition } from 'react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { SessionGuard } from '@/app/(panel)/_components/session-guard';
import type { ApiError } from '@/lib/api';
import { runSensitive } from '@/lib/identity';
import { callWithSession, getAdmin, logOut, openSession } from '@/lib/session';

const navigation = vi.hoisted(() => ({ pathname: '/administrateurs' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => navigation.pathname,
}));
vi.mock('@simplewebauthn/browser', async (original) => ({
  ...(await original<typeof webauthn>()),
  startAuthentication: vi.fn(),
}));
const startAuthentication = vi.mocked(webauthn.startAuthentication);

const OPTIONS = '/v1/admin/auth/reauthentication/options';
const VERIFY = '/v1/admin/auth/reauthentication/verify';
const INVITE = '/v1/admin/accounts/invitations';
const CANCELLED =
  "Action annulée : votre identité n'a pas été confirmée. Rien n'a été modifié.";

type Reply = { status: number; body?: object };
const ok: Reply = { status: 200 };
const invited: Reply = { status: 201, body: { status: 'invited' } };
const request = (n: number): Reply => ({
  status: 200,
  body: { challengeId: `d${n}`, options: { challenge: `defi-${n}` } },
});
const outdated: Reply = { status: 403, body: { code: 'ADMIN_MFA_REQUIRED' } };
const sessionOver: Reply = {
  status: 401,
  body: { code: 'ADMIN_SESSION_REQUIRED' },
};

/** Réponses de l'API, dans l'ordre des appels. */
let replies: Reply[];
let calls: { path: string; body: unknown }[];
const paths = () => calls.map((call) => call.path);

/** Un écran avec une action sensible, comme l'invitation d'un admin. */
function InviteForm() {
  const [message, setMessage] = useState('');
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    try {
      await runSensitive(`inviter ${email}`, () =>
        callWithSession(INVITE, { method: 'POST', body: { email } }),
      );
      setMessage('Invitation envoyée');
    } catch (error) {
      setMessage((error as ApiError).message);
    }
  }
  return (
    <form onSubmit={invite}>
      <input name="email" aria-label="Adresse" />
      <button type="submit">Inviter</button>
      <output>{message}</output>
    </form>
  );
}

const panel = () => (
  <SessionGuard>
    <InviteForm />
  </SessionGuard>
);
const address = () => screen.getByLabelText<HTMLInputElement>('Adresse');
const result = (text: string) =>
  waitFor(() =>
    expect(document.querySelector('output')?.textContent).toBe(text),
  );
const dialog = () => screen.findByRole('dialog');
const click = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name }));
const alertText = async () => (await screen.findByRole('alert')).textContent;
const usePasskey = () => click('Utiliser ma passkey');

function invite() {
  fireEvent.change(address(), { target: { value: 'bio@exemple.fr' } });
  fireEvent.click(screen.getByRole('button', { name: 'Inviter' }));
}
const later = (minutes: number) =>
  vi.setSystemTime(Date.now() + minutes * 60_000);

// jsdom ne fournit ni showModal ni close.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  replies = [];
  calls = [];
  navigation.pathname = '/administrateurs';
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({
      path: new URL(url).pathname,
      body: init.body ? JSON.parse(String(init.body)) : null,
    });
    const reply = replies.shift();
    if (!reply) throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify(reply.body ?? {}), {
      status: reply.status,
    });
  });
  startAuthentication.mockResolvedValue({
    id: 'passkey-1',
  } as webauthn.AuthenticationResponseJSON);
  openSession({
    accessToken: 'acces',
    refreshToken: 'renouvellement',
    admin: {
      id: 'a1',
      email: 'a@exemple.fr',
      name: 'Awa',
      role: 'access_manager',
    },
  });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.resetAllMocks();
});

test('juste après la connexion, l’action part sans rien redemander', async () => {
  replies = [invited];
  render(panel());
  invite();
  await result('Invitation envoyée');
  expect(paths()).toEqual([INVITE]);
});

test('une passkey ancienne est redemandée, puis vaut pour les actions suivantes', async () => {
  render(panel());
  later(5);
  invite();
  expect((await dialog()).textContent).toContain('Pour inviter bio@exemple.fr');
  // Rien ne part avant que l'admin ait cliqué.
  expect(calls).toEqual([]);

  replies = [request(1), ok, invited];
  await usePasskey();
  await result('Invitation envoyée');
  expect(startAuthentication).toHaveBeenCalledExactlyOnceWith({
    optionsJSON: { challenge: 'defi-1' },
  });
  expect(calls).toEqual([
    { path: OPTIONS, body: null },
    {
      path: VERIFY,
      body: { challengeId: 'd1', credential: { id: 'passkey-1' } },
    },
    { path: INVITE, body: { email: 'bio@exemple.fr' } },
  ]);
  expect(screen.queryByRole('dialog')).toBeNull();

  later(3);
  calls = [];
  replies = [invited];
  invite();
  await waitFor(() => expect(paths()).toEqual([INVITE]));
});

test('annuler n’exécute rien et garde la saisie', async () => {
  render(panel());
  later(5);
  invite();
  await click('Annuler');
  await result(CANCELLED);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(address().value).toBe('bio@exemple.fr');
  expect(calls).toEqual([]);
});

test('une passkey refusée ne déconnecte pas et peut être redemandée', async () => {
  render(panel());
  later(5);
  invite();
  replies = [request(1), { status: 401 }];
  await usePasskey();
  expect(await alertText()).toMatch(/^La passkey a été refusée/);
  expect(getAdmin()).not.toBeNull();

  // La demande refusée ne vaut plus rien : il en faut une nouvelle.
  replies = [request(2), ok, invited];
  await usePasskey();
  await result('Invitation envoyée');
  expect(calls[3].body).toMatchObject({ challengeId: 'd2' });
});

test('fermer la fenêtre du navigateur garde la demande déjà reçue', async () => {
  render(panel());
  later(5);
  invite();
  startAuthentication.mockRejectedValueOnce(
    Object.assign(new Error('Not allowed'), { name: 'NotAllowedError' }),
  );
  replies = [request(1), ok, invited];
  await usePasskey();
  expect(await alertText()).toMatch(/^La passkey n'a pas été confirmée/);
  await usePasskey();
  await result('Invitation envoyée');
  expect(paths()).toEqual([OPTIONS, VERIFY, INVITE]);
});

test('trop d’essais : ne pas annoncer les 15 minutes de la connexion', async () => {
  render(panel());
  later(5);
  invite();
  replies = [{ status: 429 }];
  await usePasskey();
  expect(await alertText()).toMatch(/^Trop de demandes/);
});

/** Une action lancée dans une transition, comme le fait `<form action>`. */
function ActionButton() {
  const [, startTransition] = useTransition();
  async function publish() {
    await runSensitive('publier', () => callWithSession(INVITE));
  }
  return (
    <button type="button" onClick={() => startTransition(publish)}>
      Publier
    </button>
  );
}

test('une action React en attente ne bloque pas la fenêtre', async () => {
  render(
    <SessionGuard>
      <ActionButton />
    </SessionGuard>,
  );
  later(5);
  await click('Publier');
  replies = [request(1), { status: 401 }];
  await usePasskey();
  expect(await alertText()).toMatch(/^La passkey a été refusée/);

  replies = [request(2), ok, ok];
  await usePasskey();
  await waitFor(() => expect(paths()).toContain(INVITE));
});

test('si l’API juge la passkey trop ancienne, l’action est relancée une fois', async () => {
  replies = [outdated];
  render(panel());
  invite();
  await dialog();
  replies = [request(1), ok, outdated];
  await usePasskey();
  await result(
    'Votre passkey doit être vérifiée à nouveau pour cette action. Réessayez.',
  );
  expect(paths()).toEqual([INVITE, OPTIONS, VERIFY, INVITE]);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('un rôle insuffisant est refusé sans redemander la passkey', async () => {
  replies = [{ status: 403 }];
  render(panel());
  invite();
  await result('Vos droits ne permettent pas cette action.');
  expect(paths()).toEqual([INVITE]);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('changer de page annule la demande', async () => {
  const { rerender } = render(panel());
  later(5);
  invite();
  await dialog();
  navigation.pathname = '/audit';
  rerender(panel());
  await result(CANCELLED);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('une session finie annule la demande, qui ne revient pas à la connexion suivante', async () => {
  render(panel());
  const admin = getAdmin()!;
  later(5);
  invite();
  await dialog();
  // L'API refuse la requête, puis le renouvellement.
  replies = [sessionOver, sessionOver];
  await usePasskey();
  await waitFor(() => expect(getAdmin()).toBeNull());
  expect(screen.queryByRole('dialog')).toBeNull();

  act(() => openSession({ accessToken: 'a2', refreshToken: 'r2', admin }));
  expect(address()).toBeDefined();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(paths()).not.toContain(INVITE);
});
