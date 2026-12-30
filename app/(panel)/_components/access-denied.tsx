/** Remplace un écran que le rôle ne peut pas ouvrir, sans appeler l'API. */
export function AccessDenied() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="text-page-title">Accès refusé</h1>
      <p className="text-muted">
        Votre rôle ne permet pas d’ouvrir cet écran. Choisissez-en un autre dans
        le menu.
      </p>
    </div>
  );
}
