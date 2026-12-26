import { X } from 'lucide-react';
import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

/**
 * Ouverte tant qu'elle est rendue : `{open && <Modal onClose={…}>…</Modal>}`.
 * `onClose` doit la retirer, et peut être appelée plus d'une fois.
 */
export function Modal({
  title,
  description,
  busy = false,
  onClose,
  children,
  actions,
}: {
  title: string;
  description?: string;
  /** Action en cours : la modale ne se ferme plus, pour en voir le résultat. */
  busy?: boolean;
  onClose: () => void;
  children?: ReactNode;
  /** Boutons du bas. Le premier reçoit le focus si le contenu n'a aucun champ. */
  actions: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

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
      aria-describedby={description && descriptionId}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClose={(event) => {
        // En développement, React ferme puis rouvre aussitôt la modale.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto w-full max-w-modal rounded-lg border border-border bg-app p-8 text-white backdrop:bg-black/60"
    >
      <h2 id={titleId} className="pr-10 text-modal-title">
        {title}
      </h2>
      {description && (
        <p id={descriptionId} className="mt-1">
          {description}
        </p>
      )}
      {children && <div className="mt-4">{children}</div>}
      <div className="mt-6 flex justify-end gap-2">{actions}</div>
      {/* En dernier : à l'ouverture, le focus va au contenu, pas à la croix. */}
      <button
        type="button"
        aria-label="Fermer"
        disabled={busy}
        onClick={() => onClose()}
        className="absolute top-8 right-8 flex size-8 cursor-pointer items-center justify-center rounded-sm hover:bg-surface-2 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled"
      >
        <X className="size-5" />
      </button>
    </dialog>
  );
}
