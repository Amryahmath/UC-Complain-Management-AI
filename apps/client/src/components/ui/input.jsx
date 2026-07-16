import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

const fieldStyles =
  'w-full rounded-sm border border-slate-300 dark:border-slate-600 bg-(--surface) px-3 py-2 text-sm transition-colors placeholder:text-slate-400 focus:border-primary-500 disabled:opacity-60';

export function Label({ className, children, required, ...props }) {
  return (
    <label className={cn('block text-sm font-medium mb-1.5', className)} {...props}>
      {children}
      {required && <span className="text-accent-500 ml-0.5">*</span>}
    </label>
  );
}

/** Renders label, control, hint and error together so every form field is
 *  wired to its message for screen readers without repeating the plumbing. */
function Field({ id, label, error, hint, required, children }) {
  return (
    <div>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-accent-500">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input(
  { className, label, error, hint, id, required, ...props },
  ref,
) {
  const generated = useId();
  const fieldId = id || generated;
  return (
    <Field id={fieldId} label={label} error={error} hint={hint} required={required}>
      <input
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={cn(fieldStyles, 'h-10', error && 'border-accent-500', className)}
        {...props}
      />
    </Field>
  );
});

export const Textarea = forwardRef(function Textarea(
  { className, label, error, hint, id, required, rows = 4, ...props },
  ref,
) {
  const generated = useId();
  const fieldId = id || generated;
  return (
    <Field id={fieldId} label={label} error={error} hint={hint} required={required}>
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={cn(fieldStyles, 'resize-y', error && 'border-accent-500', className)}
        {...props}
      />
    </Field>
  );
});

export const Select = forwardRef(function Select(
  { className, label, error, hint, id, required, options = [], placeholder, children, ...props },
  ref,
) {
  const generated = useId();
  const fieldId = id || generated;
  return (
    <Field id={fieldId} label={label} error={error} hint={hint} required={required}>
      <select
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={cn(fieldStyles, 'h-10', error && 'border-accent-500', className)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const text = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
        {children}
      </select>
    </Field>
  );
});
