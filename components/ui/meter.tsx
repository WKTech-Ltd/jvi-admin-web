const TONES = {
  default: ['bg-lavender/25', 'bg-lavender'],
  /** Sur une `HighlightCard` orange. */
  onOrange: ['bg-white/25', 'bg-violet'],
  /** Sur une `HighlightCard` violette. */
  onViolet: ['bg-violet', 'bg-primary'],
};

/** Barre décorative : le chiffre qu'elle illustre est toujours écrit à côté. */
export function Meter({
  ratio,
  tone = 'default',
}: {
  /** De 0 à 1. Au-delà, la barre est pleine. */
  ratio: number;
  tone?: keyof typeof TONES;
}) {
  const [track, fill] = TONES[tone];
  return (
    <div aria-hidden="true" className={`h-2 rounded-sm ${track}`}>
      <div
        className={`h-full rounded-sm ${fill}`}
        style={{ width: `${Math.min(ratio, 1) * 100}%` }}
      />
    </div>
  );
}
