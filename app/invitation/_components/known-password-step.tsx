import { Button } from '@/components/ui/button';

/**
 * Le compte a déjà un mot de passe : premier admin, ou invité qui revient après
 * l'avoir choisi. L'API ne dit pas lequel des deux, le texte couvre les deux.
 */
export function KnownPasswordStep({
  onKeep,
  onReplace,
}: {
  onKeep: () => void;
  onReplace: () => void;
}) {
  return (
    <>
      <div id="consigne-mot-de-passe" className="flex flex-col gap-3">
        <p className="font-bold">
          Gardez-le seulement si vous vous en souvenez : une fois la passkey
          créée, un mot de passe oublié ne peut pas être réinitialisé.
        </p>
        <p>
          Vous êtes le premier admin ? Votre mot de passe est celui de la
          commande de création, et il ne se change pas ici. S&apos;il est
          oublié, relancez cette commande.
        </p>
      </div>
      <div className="flex flex-col gap-6">
        <Button
          size="xl"
          aria-describedby="consigne-mot-de-passe"
          autoFocus
          onClick={onKeep}
        >
          Garder ce mot de passe
        </Button>
        <Button variant="ghost" onClick={onReplace}>
          En choisir un autre
        </Button>
      </div>
    </>
  );
}
