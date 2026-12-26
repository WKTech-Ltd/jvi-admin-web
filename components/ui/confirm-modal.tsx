import { Button } from './button';
import { ErrorMessage } from './error-message';
import { Modal } from './modal';

/** Demande de confirmer une action. S'affiche et se retire comme `Modal`. */
export function ConfirmModal({
  title,
  description,
  confirmLabel,
  variant = 'primary',
  pending = false,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  /** Les conséquences de l'action, surtout si elle est définitive. */
  description: string;
  /** Un verbe précis (« Suspendre »), plutôt que « Oui » ou « OK ». */
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  pending?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title={title}
      description={description}
      busy={pending}
      onClose={onClose}
      actions={
        <>
          <Button
            variant="ghost"
            size="lg"
            disabled={pending}
            onClick={() => onClose()}
          >
            Annuler
          </Button>
          <Button
            variant={variant}
            size="lg"
            pending={pending}
            onClick={() => onConfirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </Modal>
  );
}
