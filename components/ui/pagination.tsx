import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Nombre de numéros affichés à la fois, centrés sur la page courante. */
const VISIBLE_PAGES = 5;

const ITEM =
  'flex size-7 cursor-pointer items-center justify-center rounded-md text-label hover:bg-surface-1 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-role-pending aria-[current=page]:bg-surface-2';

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

  const firstShown = Math.max(
    1,
    Math.min(page - 2, lastPage - VISIBLE_PAGES + 1),
  );
  const pages = Array.from(
    { length: Math.min(VISIBLE_PAGES, lastPage) },
    (_, index) => firstShown + index,
  );

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-end gap-2"
    >
      {/* La liste a pu raccourcir : revenir à une page qui existe encore. */}
      <button
        type="button"
        aria-label="Page précédente"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.min(page - 1, lastPage))}
        className={ITEM}
      >
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((number) => (
        <button
          key={number}
          type="button"
          aria-label={`Page ${number}`}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onPageChange(number)}
          className={ITEM}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="Page suivante"
        disabled={page >= lastPage}
        onClick={() => onPageChange(page + 1)}
        className={ITEM}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
