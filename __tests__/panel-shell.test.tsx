import { existsSync } from 'node:fs';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { PanelShell } from '@/app/(panel)/_components/panel-shell';
import type { AdminRole } from '@/lib/api-types';
import { SCREENS, type ScreenPath } from '@/lib/screens';
import { getAdmin, logOut, openSession } from '@/lib/session';

const navigation = vi.hoisted(() => ({ segment: '' }));
vi.mock('next/navigation', () => ({
  useSelectedLayoutSegment: () => navigation.segment,
}));

// jsdom ne fournit ni showModal, ni close.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

const fetchApi = vi.fn(() => Promise.resolve(new Response('{}')));

/** Un écran qui note son affichage : c'est là qu'il appellerait l'API. */
const shown = vi.fn();
function Page() {
  shown();
  return <h1>Contenu de l’écran</h1>;
}

function open(role: AdminRole, path: ScreenPath) {
  openSession({
    accessToken: 'acces',
    refreshToken: 'renouvellement',
    admin: { id: 'a1', email: 'a@exemple.fr', name: 'Awa Diallo', role },
  });
  navigation.segment = path.slice(1);
  render(
    <PanelShell>
      <Page />
    </PanelShell>,
  );
}

// jsdom n'applique pas les tailles d'écran : pour lui, le volet reste fermé.
const menu = () => screen.getByRole('navigation', { hidden: true });
const links = () =>
  within(menu())
    .getAllByRole('link', { hidden: true })
    .map((link) => link.getAttribute('href'));

const SCREENS_BY_ROLE: Record<AdminRole, ScreenPath[]> = {
  operations: ['/sante', '/ia'],
  privacy: ['/confidentialite', '/usage'],
  access_manager: [
    '/administrateurs',
    '/audit',
    '/confidentialite',
    '/sante',
    '/ia',
    '/usage',
  ],
};
const ROLES = Object.keys(SCREENS_BY_ROLE) as AdminRole[];

beforeEach(() => {
  vi.stubGlobal('fetch', fetchApi);
});

afterEach(async () => {
  cleanup();
  await logOut();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test.each(ROLES)('le menu du rôle %s ne montre que ses écrans', (role) => {
  open(role, SCREENS_BY_ROLE[role][0]);
  expect(links()).toEqual(SCREENS_BY_ROLE[role]);
});

test.each(ROLES)('le rôle %s ouvre ses écrans, et aucun autre', (role) => {
  for (const { path } of SCREENS) {
    shown.mockClear();
    open(role, path);
    const allowed = SCREENS_BY_ROLE[role].includes(path);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      allowed ? 'Contenu de l’écran' : 'Accès refusé',
    );
    expect(shown).toHaveBeenCalledTimes(allowed ? 1 : 0);
    cleanup();
  }
  expect(fetchApi).not.toHaveBeenCalled();
});

test('chaque lien du menu mène à une page qui existe', () => {
  for (const { path } of SCREENS) {
    expect(existsSync(`app/(panel)${path}/page.tsx`), path).toBe(true);
  }
});

test("le menu montre l'écran ouvert, le nom et le rôle de l'admin", () => {
  open('privacy', '/usage');
  const current = within(menu()).getByRole('link', {
    current: 'page',
    hidden: true,
  });
  expect(current.textContent).toBe('Usage et fidélité');
  expect(screen.getByText('Awa Diallo')).toBeDefined();
  expect(
    screen.getByText('Confidentialité', { selector: 'p + span' }),
  ).toBeDefined();
});

test('le bouton du petit écran ouvre le volet du menu', () => {
  open('operations', '/sante');
  const button = screen.getByRole('button', { name: 'Menu' });
  const panel = document.getElementById(button.getAttribute('popovertarget')!);
  expect(panel?.getAttribute('popover')).toBe('auto');
  expect(panel?.contains(menu())).toBe(true);
});

/** Le bouton du menu, puis celui de la modale, qui portent le même texte. */
function leave() {
  fireEvent.click(screen.getByText('Se déconnecter'));
  return within(screen.getByRole('dialog'));
}

test('« Se déconnecter » ferme la session une fois confirmé', async () => {
  open('operations', '/sante');
  const modal = leave();
  expect(getAdmin()).not.toBeNull();

  fireEvent.click(modal.getByRole('button', { name: 'Se déconnecter' }));
  await waitFor(() => expect(getAdmin()).toBeNull());
  expect(fetchApi).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining('/v1/admin/auth/logout'),
    expect.anything(),
  );
});

test('la déconnexion annulée laisse la session ouverte', () => {
  open('operations', '/sante');
  fireEvent.click(leave().getByRole('button', { name: 'Annuler' }));

  expect(getAdmin()).not.toBeNull();
  expect(fetchApi).not.toHaveBeenCalled();
});
