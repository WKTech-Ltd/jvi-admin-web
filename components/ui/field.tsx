import { type ComponentProps, type ReactNode, useId } from 'react';

type FieldProps = { label: string; help?: string; error?: string };

/** Attributs natifs acceptés, sauf ceux que le champ gère lui-même. */
type ControlProps<T extends 'input' | 'textarea' | 'select'> = FieldProps &
  Omit<
    ComponentProps<T>,
    'id' | 'className' | 'aria-describedby' | 'aria-invalid'
  >;

const CONTROL =
  'w-full rounded-md border border-field bg-app px-4 text-white placeholder:text-muted disabled:text-disabled aria-invalid:border-danger';

/** Relie le libellé, l'aide et l'erreur au champ rendu par `children`. */
function Field({
  label,
  help,
  error,
  children,
}: FieldProps & {
  children: (control: {
    id: string;
    'aria-describedby': string | undefined;
    'aria-invalid': boolean;
  }) => ReactNode;
}) {
  const id = useId();
  const helpId = `${id}-aide`;
  const errorId = `${id}-erreur`;
  const describedBy = [help && helpId, error && errorId].filter(Boolean);

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-2 text-label">
        {label}
      </label>
      {children({
        id,
        'aria-describedby': describedBy.join(' ') || undefined,
        'aria-invalid': Boolean(error),
      })}
      {help && (
        <p id={helpId} className="mt-2 text-help text-muted">
          {help}
        </p>
      )}
      {/* Toujours présent : une zone ajoutée après coup n'est pas annoncée. */}
      <p
        id={errorId}
        aria-live="polite"
        className="text-help text-danger-text not-empty:mt-2"
      >
        {error}
      </p>
    </div>
  );
}

export function TextField({
  label,
  help,
  error,
  ...props
}: ControlProps<'input'>) {
  return (
    <Field label={label} help={help} error={error}>
      {(control) => (
        <input {...props} {...control} className={`${CONTROL} h-12`} />
      )}
    </Field>
  );
}

export function TextArea({
  label,
  help,
  error,
  rows = 4,
  ...props
}: ControlProps<'textarea'>) {
  return (
    <Field label={label} help={help} error={error}>
      {(control) => (
        <textarea
          {...props}
          {...control}
          rows={rows}
          className={`${CONTROL} py-3`}
        />
      )}
    </Field>
  );
}

/** Les choix sont des `<option>` passés en enfants. */
export function Select({
  label,
  help,
  error,
  ...props
}: ControlProps<'select'>) {
  return (
    <Field label={label} help={help} error={error}>
      {(control) => (
        <select {...props} {...control} className={`${CONTROL} h-12`} />
      )}
    </Field>
  );
}
