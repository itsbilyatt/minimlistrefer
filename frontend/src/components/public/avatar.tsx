import { cn } from "@/lib/utils";

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const sizes = {
  md: "size-11 text-sm",
  lg: "size-24 text-3xl",
} as const;

/** Placeholder avatar showing the person's initials. A neutral ring is optional; emerald is reserved for verified state. */
export function Avatar({
  name,
  size = "md",
  ring = false,
}: {
  name: string;
  size?: keyof typeof sizes;
  ring?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md bg-edge font-mono font-semibold text-ink",
        sizes[size],
        ring && "ring-1 ring-line ring-offset-2 ring-offset-canvas",
      )}
    >
      {getInitials(name)}
    </span>
  );
}
