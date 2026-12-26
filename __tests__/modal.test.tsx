import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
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
