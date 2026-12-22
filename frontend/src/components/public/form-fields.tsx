import { Check, Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { errorTextClass, inputClass } from "@/lib/public-ui";
import { MAX_USERNAME, passwordStrength } from "@/lib/validation";
import { cn } from "@/lib/utils";

interface FieldProps extends ComponentProps<"input"> {
  id: string;
  label: string;
  /** Validation message. Sets aria-invalid and is announced to screen readers. */
  error?: string;
  hint?: string;
}

const labelClass = "mb-1.5 block text-sm font-medium text-ink";

/** Hint and error text under a field. Linked to the control through aria-describedby. */
function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={`${id}-error`} role="alert" className={cn("mt-1.5 break-words text-xs", errorTextClass)}>
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-dim">
        {hint}
      </p>
    );
  }
  return null;
}

function describedBy(id: string, error?: string, hint?: string, extra?: string) {
  const ids = [error ? `${id}-error` : hint ? `${id}-hint` : undefined, extra].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function TextField({ id, label, error, hint, className, ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(inputClass, className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

interface TextAreaFieldProps extends ComponentProps<"textarea"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Id of an element (for example a character counter) that describes the textarea. */
  describedById?: string;
}

export function TextAreaField({ id, label, hint, error, describedById, className, ...props }: TextAreaFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint, describedById)}
        className={cn(inputClass, "h-auto min-h-28 resize-y py-2.5 leading-relaxed", className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

interface SelectFieldProps extends ComponentProps<"select"> {
  id: string;
  label: string;
}

export function SelectField({ id, label, className, children, ...props }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} name={id} className={cn(inputClass, className)} {...props}>
        {children}
      </select>
    </div>
  );
}

export type AvailabilityState = "idle" | "checking" | "available" | "taken";

/** Live availability line under the username field. Announced politely. */
function Availability({ id, state }: { id: string; state: AvailabilityState }) {
  return (
    <p id={`${id}-availability`} aria-live="polite" className="mt-1.5 min-h-4 text-xs text-dim">
      {state === "checking" && (
        <span className="inline-flex items-center gap-1">
          <LoaderCircle className="size-3 animate-spin" aria-hidden="true" /> Checking availability
        </span>
      )}
      {state === "available" && (
        <span className="inline-flex items-center gap-1 text-ink">
          <Check className="size-3" aria-hidden="true" /> Username is available
        </span>
      )}
      {state === "taken" && (
        <span className={cn("inline-flex items-center gap-1", errorTextClass)}>
          <X className="size-3" aria-hidden="true" /> Username is taken
        </span>
      )}
    </p>
  );
}

/** Username input with a fixed "@" prefix, a length cap and an optional availability state. */
export function UsernameField({
  id,
  label,
  error,
  hint,
  className,
  availability,
  ...props
}: FieldProps & { availability?: AvailabilityState }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-dim">
          @
        </span>
        <input
          id={id}
          name={id}
          type="text"
          maxLength={MAX_USERNAME}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error || availability === "taken" ? true : undefined}
          aria-describedby={describedBy(id, error, hint, availability ? `${id}-availability` : undefined)}
          className={cn(inputClass, "pl-7", className)}
          {...props}
        />
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
      {availability && !error && <Availability id={id} state={availability} />}
    </div>
  );
}

/** Four-segment strength meter. Text label as well as bars, so it is not color alone. */
function StrengthMeter({ id, value }: { id: string; value: string }) {
  const { score, label } = passwordStrength(value);
  if (!value) return null;
  return (
    <div id={`${id}-strength`} className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span key={step} className={cn("h-1 flex-1 rounded-sm", score >= step ? "bg-ink" : "bg-edge")} />
        ))}
      </div>
      <p className="mt-1 font-mono text-xs text-dim">Strength: {label}</p>
    </div>
  );
}

/** Password input with a show/hide toggle and an optional strength hint. UI only. */
export function PasswordField({
  id,
  label,
  error,
  hint,
  className,
  showStrength,
  onChange,
  ...props
}: FieldProps & { showStrength?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint, showStrength && value ? `${id}-strength` : undefined)}
          className={cn(inputClass, "pr-12", className)}
          onChange={(event) => {
            setValue(event.target.value);
            onChange?.(event);
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
      {showStrength && <StrengthMeter id={id} value={value} />}
    </div>
  );
}
