import { useEffect, useState } from "react";
import { focusFirstInvalid } from "./validation";

/**
 * Focuses the first invalid control after a failed submit. Attach `formRef` to the `<form>` (it is a callback
 * ref) and call `focusInvalid()` right after setting errors; the focus happens once the error state has
 * rendered and aria-invalid is on the control.
 */
export function useFocusInvalid() {
  const [form, setForm] = useState<HTMLFormElement | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (tick > 0) focusFirstInvalid(form);
    // Only a new failed submit (tick) should move focus, not the form element changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  return { formRef: setForm, focusInvalid: () => setTick((current) => current + 1) };
}
