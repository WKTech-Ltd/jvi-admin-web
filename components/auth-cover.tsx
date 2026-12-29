import Image from 'next/image';

/**
 * Photo décorative à droite des pages ouvertes sans session. Laissée en
 * chargement différé : cachée sur un petit écran, elle n'y est pas téléchargée.
 */
export function AuthCover() {
  return (
    <div className="sticky top-4 m-4 hidden h-[calc(100dvh-2rem)] flex-1 overflow-hidden rounded-xl bg-surface-2 lg:block">
      <Image
        src="/cover-login.webp"
        alt=""
        fill
        sizes="50vw"
        fetchPriority="high"
        className="object-cover"
      />
    </div>
  );
}
