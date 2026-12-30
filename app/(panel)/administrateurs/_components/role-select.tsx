import { Select } from '@/components/ui/field';
import type { AdminRole } from '@/lib/api-types';
import { ROLES } from '@/lib/roles';

/** Choix d'un rôle, avec une phrase qui explique celui qui est choisi. */
export function RoleSelect({
  value,
  onChange,
}: {
  /** Vide tant que rien n'est choisi : aucun rôle n'est proposé d'office. */
  value: AdminRole | '';
  onChange: (role: AdminRole) => void;
}) {
  return (
    <Select
      label="Choisir un rôle"
      name="role"
      help={
        value
          ? ROLES[value].description
          : "Ce que permet le rôle choisi s'affiche ici."
      }
      value={value}
      onChange={(event) => onChange(event.target.value as AdminRole)}
      required
    >
      {!value && <option value="">Aucun rôle choisi</option>}
      {Object.entries(ROLES).map(([role, { label }]) => (
        <option key={role} value={role}>
          {label}
        </option>
      ))}
    </Select>
  );
}
