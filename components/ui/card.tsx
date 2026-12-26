import { type ReactNode, useId } from 'react';

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg bg-surface-1 p-6"
    >
      <h2 id={titleId} className="text-section">
        {title}
      </h2>
      {children}
    </section>
  );
}
