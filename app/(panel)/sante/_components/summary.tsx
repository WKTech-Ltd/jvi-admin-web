import { StatusMessage } from '@/components/ui/status-message';
import type { ServicePart } from './service-parts';

/** L'état général en une phrase, relue à voix haute quand elle change. */
export function Summary({ parts }: { parts: ServicePart[] }) {
  const unknown = parts.filter(({ state }) => state === 'unknown').length;
  const up = parts.filter(({ state }) => state === 'up').length;
  const problems = parts.length - unknown - up;

  return (
    <div role="status">
      {up === parts.length ? (
        <StatusMessage>
          Tout fonctionne : aucun problème sur les {parts.length} parties du
          service.
        </StatusMessage>
      ) : (
        <StatusMessage tone="danger">
          {problems > 1
            ? `${problems} parties sur ${parts.length} ont un problème.`
            : `${problems} partie sur ${parts.length} a un problème.`}
          {unknown > 0 && ` Impossible à vérifier : ${unknown}.`}
        </StatusMessage>
      )}
    </div>
  );
}
