import type { ReactNode } from 'react';

/** Les lignes sont des `<tr>` et des `<td>` ordinaires, passés en enfants. */
export function Table({
  caption,
  hideCaption = false,
  columns,
  children,
}: {
  /** Titre du tableau, toujours lu par les lecteurs d'écran. */
  caption: string;
  /** Quand le titre de la page dit déjà ce que contient le tableau. */
  hideCaption?: boolean;
  columns: string[];
  children: ReactNode;
}) {
  return (
    // `relative` : sans lui, les textes `sr-only` des cellules élargiraient la page.
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-cell">
        <caption
          className={hideCaption ? 'sr-only' : 'px-4 text-left text-section'}
        >
          {caption}
        </caption>
        <thead className="text-muted">
          <tr className="border-b border-border-strong">
            {columns.map((column) => (
              <th key={column} scope="col" className="h-14 px-4 font-normal">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:h-14.5 [&_td]:px-4 [&_tr]:border-b [&_tr]:border-border">
          {children}
        </tbody>
      </table>
    </div>
  );
}
