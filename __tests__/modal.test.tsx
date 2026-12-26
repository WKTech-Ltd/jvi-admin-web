import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Modal } from '@/components/ui/modal';

// jsdom ne fournit ni showModal ni close. Comme dans un navigateur,
// l'événement « close » arrive après la fermeture, pas pendant.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event('close')));
  };
});

afterEach(cleanup);

const closeEvent = () => new Promise((resolve) => setTimeout(resolve, 10));

test("s'ouvre avec son titre et prévient quand on la ferme", async () => {
  const onClose = vi.fn();
  // StrictMode : le montage en double du développement ne doit pas la fermer.
  render(
    <StrictMode>
      <Modal title="Publier la version 1.1 ?" onClose={onClose} actions={null}>
        Cette action est définitive.
      </Modal>
    </StrictMode>,
  );
  const dialog = screen.getByRole<HTMLDialogElement>('dialog', {
    name: 'Publier la version 1.1 ?',
  });
  await closeEvent();
  expect(dialog.open).toBe(true);
  expect(onClose).not.toHaveBeenCalled();

  dialog.close();
  await closeEvent();
  expect(onClose).toHaveBeenCalledOnce();
});

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

test('la confirmation annonce les conséquences et sépare les deux choix', () => {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <ConfirmModal
      title="Suspendre ce compte ?"
      description="Ses sessions seront fermées."
      confirmLabel="Suspendre"
      variant="danger"
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  const describedBy = screen
    .getByRole('dialog')
    .getAttribute('aria-describedby');
  expect(document.getElementById(describedBy!)?.textContent).toBe(
    'Ses sessions seront fermées.',
  );

  fireEvent.click(button('Annuler'));
  expect(onClose).toHaveBeenCalledOnce();
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.click(button('Suspendre'));
  expect(onConfirm).toHaveBeenCalledOnce();
});

test("pendant l'envoi, la confirmation ne se ferme pas ; un échec s'affiche", () => {
  const props = {
    title: 'Publier ?',
    description: 'Cette action est définitive.',
    confirmLabel: 'Publier',
    onConfirm: vi.fn(),
    onClose: vi.fn(),
  };
  const { rerender } = render(<ConfirmModal {...props} pending />);
  for (const name of ['Annuler', 'Publier', 'Fermer']) {
    expect(button(name).disabled).toBe(true);
  }
  // Échap : le navigateur envoie « cancel », et ferme sauf s'il est annulé.
  const escape = new Event('cancel', { cancelable: true });
  screen.getByRole('dialog').dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);

  rerender(<ConfirmModal {...props} error="La publication a échoué." />);
  expect(screen.getByRole('alert').textContent).toBe(
    'La publication a échoué.',
  );
  expect(button('Fermer').disabled).toBe(false);
});
