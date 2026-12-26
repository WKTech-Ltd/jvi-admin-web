/** Purement décoratif : le texte voisin dit ce qui est en cours. */
export function Spinner({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`rounded-full border-2 motion-safe:animate-spin ${className}`}
    />
  );
}
