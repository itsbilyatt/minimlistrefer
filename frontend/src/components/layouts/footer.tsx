import { Link } from "react-router-dom";
import { mutedLinkClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

const LINKS: { label: string; to: string }[] = [
  { label: "Directory", to: "/directory" },
  { label: "How it's free", to: "/#how-its-free" },
  { label: "Terms", to: "/terms" },
  { label: "Privacy", to: "/privacy" },
];

/** The one footer, shared by the public and signed-in layouts. */
export function Footer() {
  return (
    <footer className="border-t border-edge">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="text-xs text-dim">© 2026 minimalistrefer. Free for candidates and employees.</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-1">
            {LINKS.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className={cn("inline-flex min-h-11 items-center px-2 text-xs", mutedLinkClass)}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
