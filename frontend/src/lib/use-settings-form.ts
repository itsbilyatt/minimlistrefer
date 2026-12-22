import { useRef, useState, type FormEvent } from "react";
import { useFocusInvalid } from "./use-focus-invalid";
import { hasErrors, type FieldErrors } from "./validation";

export type FormValues = Record<string, string | boolean>;

/** Widens inferred literals (`true`, `"members"`) back to `boolean` and `string`, so fields can change. */
type Widen<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] extends string ? string : T[K] };


/**
 * Controlled settings form: tracks dirty state against the last saved values, validates on submit,
 * shows a saving state and marks saved only after the API confirms persistence.
 */
export function useSettingsForm<I extends FormValues>(
  initialValues: I,
  validate?: (values: Widen<I>) => FieldErrors,
  save?: (values: Widen<I>) => Promise<void>,
) {
  type T = Widen<I>;
  const initial = initialValues as T;
  const [values, setValues] = useState<T>(initial);
  const [saved, setSaved] = useState<T>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const submitting = useRef(false);
  const [justSaved, setJustSaved] = useState(false);
  const { formRef: attachForm, focusInvalid } = useFocusInvalid();

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  function set<K extends keyof T>(key: K, value: T[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!dirty || submitting.current) return;
    const next = validate?.(values) ?? {};
    setErrors(next);
    if (hasErrors(next)) {
      focusInvalid();
      return;
    }
    submitting.current = true;
    setSaving(true);
    setFormError("");
    setJustSaved(false);
    const submitted = { ...values };
    try {
      if (!save) throw new Error("This setting cannot be changed yet.");
      await save(submitted);
      setSaved(submitted);
      setJustSaved(true);
    } catch (failure) {
      setFormError(failure instanceof Error ? failure.message : "Could not save changes. Please retry.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  /** Resets both the working values and the saved baseline, for example to clear password fields after saving. */
  function reset(next: T = initial) {
    setValues(next);
    setSaved(next);
    setErrors({});
  }

  return { values, set, errors, formError, dirty, saving, justSaved, submit, reset, bindForm: attachForm };
}
