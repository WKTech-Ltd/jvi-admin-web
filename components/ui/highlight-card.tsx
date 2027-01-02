import { type ReactNode, useId } from 'react';

const TONES = {
  orange: { card: 'bg-primary', circle: 'bg-white/25' },
  violet: { card: 'bg-highlight', circle: 'bg-white/6' },
};

/** Un chiffre à voir en premier, sur une carte de couleur. */
export function HighlightCard({
  title,
  titleAs: Title = 'h2',
  tone = 'violet',
  children,
}: {
  title: string;
  titleAs?: 'h2' | 'h3';
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const titleId = useId();
  const { card, circle } = TONES[tone];
  return (
    <section
      aria-labelledby={titleId}
      className={`relative isolate flex flex-col gap-3 overflow-hidden rounded-xl p-6 text-label ${card}`}
    >
      <div
        aria-hidden="true"
        className={`absolute -top-30 -right-12 -z-10 size-44 rounded-full ${circle}`}
      />
      <Title id={titleId} className="font-semibold">
        {title}
      </Title>
      {children}
    </section>
  );
}
