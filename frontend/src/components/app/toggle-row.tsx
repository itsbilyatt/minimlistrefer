import * as Switch from "@radix-ui/react-switch";

/**
 * A labeled on/off switch built on Radix Switch. Controlled: pass `checked` and `onCheckedChange`.
 * With a `name`, Radix renders a hidden input so the value is part of the surrounding form data.
 */
export function ToggleRow({
  id,
  name,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string;
  name?: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div className="min-w-0">
        <p id={`${id}-label`} className="text-sm font-medium text-white">
          {label}
        </p>
        <p id={`${id}-desc`} className="mt-1 break-words text-sm leading-relaxed text-dim">
          {description}
        </p>
      </div>
      <Switch.Root
        id={id}
        name={name}
        value="on"
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
        className="group -my-2 flex h-11 w-12 shrink-0 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="relative h-6 w-11 rounded-md bg-line transition-colors duration-150 group-data-[state=checked]:bg-accent">
          <Switch.Thumb className="block size-5 translate-x-0.5 rounded-sm bg-white transition-transform duration-150 data-[state=checked]:translate-x-[22px]" />
        </span>
      </Switch.Root>
    </div>
  );
}
