import type { ReactNode } from 'react';

/** Les lignes sont des `<tr>` et des `<td>` ordinaires, passés en enfants. */
export function Table({
  caption,
  columns,
  children,
}: {
  /** Lu par les lecteurs d'écran, invisible à l'écran. */
  caption: string;
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-cell">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-label text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-normal">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-t [&_tr]:border-border">
          {children}
        </tbody>
      </table>
    </div>
  );
}
