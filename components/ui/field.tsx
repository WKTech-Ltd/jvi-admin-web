import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import {
  type ComponentProps,
  type ReactNode,
  useId,
  useLayoutEffect,
  useState,
} from 'react';

type FieldProps = { label: string; help?: string; error?: string };

/** Attributs natifs acceptés, sauf ceux que le champ gère lui-même. */
type ControlProps<T extends 'input' | 'textarea' | 'select'> = FieldProps &
  Omit<
    ComponentProps<T>,
    'id' | 'className' | 'aria-describedby' | 'aria-invalid'
  >;

const CONTROL =
  'w-full border text-white disabled:text-disabled aria-invalid:border-danger';

const VARIANTS = {
  default: {
    label: 'mb-1 text-label',
    control:
      'rounded-sm border-field bg-app px-2.5 text-label placeholder:text-muted',
  },
  /** Pages de connexion. */
  auth: {
    label: 'mb-2 font-display font-bold',
    control:
      'rounded-lg border-field-auth bg-surface-3 px-4 font-display placeholder:text-white/70',
  },
};

type Variant = keyof typeof VARIANTS;

const HEIGHTS: Record<Variant, string> = { default: 'h-9', auth: 'h-16' };

const inputClass = (variant: Variant) =>
  `${CONTROL} ${VARIANTS[variant].control} ${HEIGHTS[variant]}`;

/** Relie le libellé, l'aide et l'erreur au champ rendu par `children`. */
function Field({
  label,
  help,
  error,
  variant = 'default',
  children,
}: FieldProps & {
  variant?: Variant;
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
      <label htmlFor={id} className={VARIANTS[variant].label}>
        {label}
      </label>
      {/* `relative` : les icônes se placent par rapport au champ. */}
      <div className="relative flex">
        {children({
          id,
          'aria-describedby': describedBy.join(' ') || undefined,
          'aria-invalid': Boolean(error),
        })}
      </div>
      {help && (
        <p id={helpId} className="mt-1 text-help text-muted">
          {help}
        </p>
      )}
      {/* Toujours présent : une zone ajoutée après coup n'est pas annoncée. */}
      <p
        id={errorId}
        aria-live="polite"
        className="text-help text-danger-text not-empty:mt-1"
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
  variant = 'default',
  icon,
  ...props
}: ControlProps<'input'> & {
  variant?: Variant;
  /** Icône décorative, à gauche du texte. */
  icon?: ReactNode;
}) {
  return (
    <Field label={label} help={help} error={error} variant={variant}>
      {(control) => (
        <>
          <input
            {...props}
            {...control}
            className={`${inputClass(variant)} ${icon ? 'pl-7.5' : ''}`}
          />
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center [&>svg]:size-4">
              {icon}
            </span>
          )}
        </>
      )}
    </Field>
  );
}

export function PasswordField({
  label,
  help,
  error,
  variant = 'default',
  ...props
}: Omit<ControlProps<'input'>, 'type'> & { variant?: Variant }) {
  const [visible, setVisible] = useState(false);

  // Next.js garde les pages quittées : au retour, le mot de passe est remasqué.
  useLayoutEffect(() => () => setVisible(false), []);

  return (
    <Field label={label} help={help} error={error} variant={variant}>
      {(control) => (
        <>
          <input
            {...props}
            {...control}
            type={visible ? 'text' : 'password'}
            className={`${inputClass(variant)} pr-12`}
          />
          <button
            type="button"
            aria-label="Afficher le mot de passe"
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center"
          >
            {visible ? (
              <EyeOff className="size-5" />
            ) : (
              <Eye className="size-5" />
            )}
          </button>
        </>
      )}
    </Field>
  );
}

export function TextArea({
  label,
  help,
  error,
  rows = 7,
  ...props
}: ControlProps<'textarea'>) {
  return (
    <Field label={label} help={help} error={error}>
      {(control) => (
        <textarea
          {...props}
          {...control}
          rows={rows}
          className={`${CONTROL} ${VARIANTS.default.control} py-2.5`}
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
        <>
          <select
            {...props}
            {...control}
            className={`${inputClass('default')} appearance-none pr-8`}
          />
          <ChevronDown className="pointer-events-none absolute top-2.5 right-2.5 size-4" />
        </>
      )}
    </Field>
  );
}
