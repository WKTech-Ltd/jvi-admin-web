import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

/**
 * Ouverte tant qu'elle est rendue : `{open && <Modal onClose={…}>…</Modal>}`.
 * `onClose` doit la retirer, et peut être appelée plus d'une fois.
 */
export function Modal({
  title,
  onClose,
  children,
  actions,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Boutons du bas. Le premier reçoit le focus si le contenu n'a aucun champ. */
  actions: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Next.js cache les pages quittées sans les détruire : sans ce nettoyage,
  // la modale serait encore ouverte au retour.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={(event) => {
        // En développement, React ferme puis rouvre aussitôt la modale.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto w-full max-w-modal rounded-xl bg-popover p-8 text-white backdrop:bg-black/70"
    >
      <h2 id={titleId} className="text-modal-title">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
      <div className="mt-8 flex justify-end gap-4">{actions}</div>
    </dialog>
  );
}
