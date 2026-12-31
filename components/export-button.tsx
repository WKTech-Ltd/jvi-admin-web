import { Download } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { ApiError, ApiPath } from '@/lib/api';
import { saveFile } from '@/lib/save-file';
import { callWithSession } from '@/lib/session';
import { Button } from './ui/button';
import { ErrorMessage } from './ui/error-message';

/**
 * Télécharge un export. Un simple lien ne suffit pas : l'API veut le jeton dans
 * un en-tête. Elle note chaque export dans l'historique.
 */
export function ExportButton({
  path,
  fileName,
  children,
}: {
  path: ApiPath;
  /** Choisi ici : le navigateur ne laisse pas lire celui de l'API. */
  fileName: string;
  children: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const download = async () => {
    setPending(true);
    setError(undefined);
    try {
      saveFile(await callWithSession<Blob>(path, { file: true }), fileName);
    } catch (error) {
      setError((error as ApiError).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="secondary"
        size="sm"
        pending={pending}
        onClick={download}
      >
        {!pending && <Download />}
        {children}
      </Button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  );
}
