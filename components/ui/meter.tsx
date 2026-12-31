/** Barre décorative : le chiffre qu'elle illustre est toujours écrit à côté. */
export function Meter({
  ratio,
  tone = 'default',
}: {
  /** De 0 à 1. Au-delà, la barre est pleine. */
  ratio: number;
  tone?: 'default' | 'danger';
}) {
  const [track, fill] =
    tone === 'danger'
      ? ['bg-danger/25', 'bg-danger']
      : ['bg-lavender/25', 'bg-lavender'];
  return (
    <div aria-hidden="true" className={`h-2 rounded-sm ${track}`}>
      <div
        className={`h-full rounded-sm ${fill}`}
        style={{ width: `${Math.min(ratio, 1) * 100}%` }}
      />
    </div>
  );
}
