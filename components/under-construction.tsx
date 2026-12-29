/** Contenu provisoire d'une page dont l'écran n'est pas encore écrit. */
export function UnderConstruction({ title }: { title: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>Cet écran est en cours de construction.</p>
    </main>
  );
}
