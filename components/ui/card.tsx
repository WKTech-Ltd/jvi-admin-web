import { type ReactNode, useId } from 'react';

export function Card({
  title,
  titleAs: Title = 'h2',
  children,
}: {
  title: string;
  /** `h3` dans une page dont les parties ont déjà leur titre. */
  titleAs?: 'h2' | 'h3';
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg bg-surface-1 p-6"
    >
      <Title id={titleId} className="text-section">
        {title}
      </Title>
      {children}
    </section>
  );
}
