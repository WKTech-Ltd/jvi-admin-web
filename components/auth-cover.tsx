import Image from 'next/image';

/**
 * Photo décorative à droite des pages ouvertes sans session. Laissée en
 * chargement différé : cachée sur un petit écran, elle n'y est pas téléchargée.
 */
export function AuthCover() {
  return (
    <div className="relative sticky top-4 m-4 hidden h-[calc(100dvh-2rem)] flex-1 overflow-hidden rounded-xl bg-surface-2 lg:block">
      <Image
        src="/cover-login.webp"
        alt=""
        fill
        sizes="50vw"
        fetchPriority="high"
        className="object-cover"
      />
      {/*
       * Le noir à 60 % garde le texte lisible même sur la zone la plus claire
       * de la photo : au pire 5,7:1. Une carte translucide claire, comme sur la
       * maquette, ne le garantirait pas.
       */}
      <div className="absolute inset-x-6 bottom-6 rounded-lg border border-white/15 bg-black/60 p-6 backdrop-blur-md">
        <p className="font-display text-quote text-white">
          Ici, aucun récit n’est lisible.
        </p>
        <p className="mt-2 max-w-prose text-help text-white/90">
          Le panel ne donne que des chiffres d’ensemble, jamais le contenu du
          journal d’une personne.
        </p>
      </div>
    </div>
  );
}
