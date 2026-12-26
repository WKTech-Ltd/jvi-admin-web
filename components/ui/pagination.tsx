import { Button } from './button';

/** `page` (à partir de 1), `limit` et `total` : tels que renvoyés par l'API. */
export function Pagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  if (lastPage === 1 && page === 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-4"
    >
      {/* La liste a pu raccourcir : revenir à une page qui existe encore. */}
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.min(page - 1, lastPage))}
      >
        Précédent
      </Button>
      <p className="text-label text-muted">
        Page {page} sur {lastPage}
      </p>
      <Button
        variant="secondary"
        disabled={page >= lastPage}
        onClick={() => onPageChange(page + 1)}
      >
        Suivant
      </Button>
    </nav>
  );
}
