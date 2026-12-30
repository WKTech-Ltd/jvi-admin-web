import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Activity } from 'react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { SessionGuard } from '@/app/(panel)/_components/session-guard';
import PublishPolicyPage from '@/app/(panel)/confidentialite/publier/page';
import { logOut, openSession } from '@/lib/session';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/confidentialite/publier',
}));
vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: async () => ({ id: 'passkey' }),
}));

const FR = 'Nouveau prestataire.';
const EN = 'New provider.';

/** La version en vigueur côté API, et ce qu'elle répond aux publications. */
let current: string;
let publish: (version: string) => Response | Promise<Response>;
let sent: { version: string; changes: { fr: string; en: string } }[];

const json = (status: number, body: object = {}) =>
  new Response(JSON.stringify(body), { status });
const accept = (version: string) => {
  current = version;
  return json(201, { version });
};

const page = (visible = true) => (
  <SessionGuard>
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <PublishPolicyPage />
    </Activity>
  </SessionGuard>
);
const title = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
const text = (label: string) =>
  screen.getByLabelText<HTMLTextAreaElement>(label);
const type = (label: string, value: string) =>
  fireEvent.change(text(label), { target: { value } });
const radio = (name: RegExp) =>
  screen.getByRole<HTMLInputElement>('radio', { name });
const button = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string | RegExp, options?: object) =>
  fireEvent.click(button(name), options);
const alertText = async () => (await screen.findByRole('alert')).textContent;

async function fill(version = /^2\.0/) {
  await title('Publier une version');
  fireEvent.click(radio(version));
  type('Ce qui change, en français', ` ${FR}\n`);
  type('Ce qui change, en anglais', EN);
  fireEvent.click(screen.getByRole('checkbox'));
}
async function review() {
  await fill();
  click('Continuer');
  await title('Relisez avant de publier');
}
const keptTexts = () => {
  expect(text('Ce qui change, en français').value).toBe(` ${FR}\n`);
  expect(text('Ce qui change, en anglais').value).toBe(EN);
};

// jsdom ne fournit ni showModal, ni close.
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
  current = '1.0';
  publish = accept;
  sent = [];
  vi.stubGlobal('fetch', async (address: string, init: RequestInit) => {
    const { pathname } = new URL(address);
    if (pathname.endsWith('/options')) {
      return json(200, { challengeId: 'd1', options: {} });
    }
    if (!pathname.endsWith('/consent-policy')) return json(200);
    if (init.method === 'POST') {
      const body = JSON.parse(String(init.body));
      sent.push(body);
      return publish(body.version);
    }
    return json(200, {
      versions: [
        {
          version: current,
          publishedAt: null,
          changes: null,
          asksConsent: true,
        },
      ],
    });
  });
  openSession({
    accessToken: 'acces',
    refreshToken: 'r',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa', role: 'privacy' },
  });
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('seules les deux versions suivantes sont proposées, avec leur effet', async () => {
  current = '2.9';
  render(page());
  await title('Publier une version');
  const choices = screen.getAllByRole<HTMLInputElement>('radio');
  expect(choices.map(({ labels }) => labels![0].textContent)).toEqual([
    expect.stringMatching(/^2\.10 : mineureInforme seulement/),
    expect.stringMatching(/^3\.0 : majeureRedemande l'accord de tous/),
  ]);
  // Rien d'office : c'est à l'admin de choisir.
  expect(choices.some(({ checked }) => checked)).toBe(false);
});

test('tout est obligatoire avant la relecture', async () => {
  render(page());
  await title('Publier une version');
  const controls = [
    ...screen.getAllByRole<HTMLInputElement>('radio'),
    ...screen.getAllByRole<HTMLTextAreaElement>('textbox'),
    screen.getByRole<HTMLInputElement>('checkbox', {
      name: /L'application affiche déjà le nouveau texte/,
    }),
  ];
  expect(controls).toHaveLength(5);
  expect(controls.every(({ required }) => required)).toBe(true);
  click('Continuer');
  await title('Publier une version');
});

test('un texte trop long est signalé, jamais coupé', async () => {
  render(page());
  await fill();
  const french = text('Ce qui change, en français');
  expect(french.maxLength).toBe(-1);
  type('Ce qui change, en français', 'é'.repeat(2003));
  screen.getByText(/Texte trop long : retirez 3 caractère/);
  screen.getByText(/2\s003 \/ 2\s000 caractères/);
  click('Continuer');
  await title('Publier une version');
  expect(document.activeElement).toBe(french);

  // Les espaces autour ne comptent pas : l'API les retire.
  type('Ce qui change, en français', `${'é'.repeat(2000)}  `);
  click('Continuer');
  await title('Relisez avant de publier');
});

test('un texte fait d’espaces ne passe pas', async () => {
  render(page());
  await fill();
  type('Ce qui change, en anglais', '   ');
  click('Continuer');
  screen.getByText('Ce texte ne contient que des espaces.');
  await title('Publier une version');
});

test('la relecture montre tout et rappelle que c’est définitif', async () => {
  render(page());
  await review();
  screen.getByText(/immédiate et définitive : elle ne s'annule pas/);
  screen.getByText('2.0 : majeure, après la 1.0');
  screen.getByText(/^Redemande l'accord de tous/);
  screen.getByText(FR);
  expect(screen.getByText(EN).lang).toBe('en');
  expect(sent).toEqual([]);

  click('Corriger');
  await title('Publier une version');
  keptTexts();
  expect(radio(/^2\.0/).checked).toBe(true);
});

test('la version publiée est annoncée en vigueur', async () => {
  render(page());
  await review();
  click('Publier la version 2.0');
  const done = await title('La version 2.0 est en vigueur');
  expect(document.activeElement).toBe(done);
  expect(sent).toEqual([{ version: '2.0', changes: { fr: FR, en: EN } }]);
  expect(
    screen
      .getByRole('link', { name: 'Voir les versions' })
      .getAttribute('href'),
  ).toBe('/confidentialite');
});

test('sans passkey récente, l’annulation garde les textes', async () => {
  render(page());
  await review();
  vi.setSystemTime(Date.now() + 5 * 60_000);
  click('Publier la version 2.0');
  const dialog = await screen.findByRole('dialog');
  expect(dialog.textContent).toMatch(/Pour publier la version 2\.0/);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(await alertText()).toMatch(/Rien n'a été modifié/);
  expect(sent).toEqual([]);
  click('Corriger');
  await title('Publier une version');
  keptTexts();
});

test('la passkey confirmée, la publication part', async () => {
  render(page());
  await review();
  vi.setSystemTime(Date.now() + 5 * 60_000);
  click('Publier la version 2.0');
  await screen.findByRole('dialog');
  click('Utiliser ma passkey');
  await title('La version 2.0 est en vigueur');
  expect(sent).toHaveLength(1);
});

test('si une autre version vient de paraître, il faut choisir de nouveau', async () => {
  publish = () => {
    current = '2.0';
    return json(409, { code: 'CONSENT_POLICY_VERSION_CONFLICT' });
  };
  render(page());
  await review();
  click('Publier la version 2.0');
  await title('Publier une version');
  expect(await alertText()).toMatch(/Une autre version vient de paraître/);
  await screen.findByText(/en vigueur : version 2\.0/);
  expect(radio(/^2\.1/).checked).toBe(false);
  expect(radio(/^3\.0/).checked).toBe(false);
  keptTexts();

  // Choisir ne suffit pas : la relecture passe toujours par « Continuer ».
  fireEvent.click(radio(/^2\.1/));
  await title('Publier une version');
  click('Continuer');
  await title('Relisez avant de publier');
});

test('après un 409, le choix est à refaire même si la liste a du retard', async () => {
  // Le serveur garde la liste 30 secondes : la 2.0 y est encore proposée.
  publish = () => json(409, { code: 'CONSENT_POLICY_VERSION_CONFLICT' });
  render(page());
  await review();
  click('Publier la version 2.0');
  await title('Publier une version');
  expect(await alertText()).toMatch(/Une autre version vient de paraître/);
  expect(radio(/^2\.0/).checked).toBe(false);
  keptTexts();
});

test('sans réponse du serveur, l’écran relit ce qui est en vigueur', async () => {
  publish = (version) => {
    accept(version);
    throw new TypeError('Failed to fetch');
  };
  render(page());
  await review();
  click('Publier la version 2.0');
  // La version a paru malgré tout : elle n'est plus proposée.
  await screen.findByText(/en vigueur : version 2\.0/);
  expect(await alertText()).toMatch(/Connexion au serveur impossible/);
  expect(screen.queryByRole('radio', { name: /^2\.0/ })).toBeNull();
  keptTexts();
});

test('un autre échec laisse réessayer sans rien ressaisir', async () => {
  publish = () => json(500);
  render(page());
  await review();
  click('Publier la version 2.0');
  expect(await alertText()).toMatch(/Le serveur a rencontré une erreur/);
  publish = accept;
  click('Publier la version 2.0');
  await title('La version 2.0 est en vigueur');
});

test('un double-clic ne publie pas', async () => {
  let answer = () => {};
  publish = (version) =>
    new Promise((resolve) => {
      answer = () => resolve(accept(version));
    });
  render(page());
  await review();
  // Le second clic d'un double-clic sur « Continuer ».
  click('Publier la version 2.0', { detail: 2 });
  expect(sent).toEqual([]);

  click('Publier la version 2.0');
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(button(/Publier/).disabled).toBe(true);
  expect(button('Corriger').disabled).toBe(true);
  click(/Publier/);
  expect(sent).toHaveLength(1);
  answer();
  await title('La version 2.0 est en vigueur');
});

test('au retour sur la page, les textes restent mais sont à relire', async () => {
  const { rerender } = render(page());
  await review();
  rerender(page(false));
  rerender(page());
  await title('Publier une version');
  keptTexts();

  click('Continuer');
  click('Publier la version 2.0');
  await title('La version 2.0 est en vigueur');
  rerender(page(false));
  rerender(page());
  await title('Publier une version');
  expect(text('Ce qui change, en français').value).toBe('');
  await screen.findByText(/en vigueur : version 2\.0/);
});
