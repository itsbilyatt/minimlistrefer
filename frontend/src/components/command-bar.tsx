import * as RadixDialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { X } from "lucide-react";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDirectory } from "@/lib/use-directory";
import { useCommandBar } from "@/lib/command-bar-context";
import {
  EMPTY_FILTERS,
  chipsOf,
  readFilters,
  toggleIn,
  withoutChip,
  writeFilters,
  type ListGroup,
} from "@/lib/directory-filters";
import { fuzzyMatch } from "@/lib/fuzzy";

type GroupKey = ListGroup | "referrer";

interface Item {
  /** Stable lowercase id used as the cmdk value. */
  id: string;
  group: GroupKey;
  label: string;
  /** Secondary text, shown muted. */
  detail?: string;
  /** Username, for referrer items. */
  username?: string;
}

const GROUPS: { key: GroupKey; heading: string }[] = [
  { key: "company", heading: "Companies" },
  { key: "role", heading: "Roles" },
  { key: "skill", heading: "Skills" },
  { key: "referrer", heading: "Referrers" },
];

const MAX_PER_GROUP = 8;

function makeId(group: GroupKey, label: string) {
  return `${group}::${label}`.toLowerCase();
}

/** Renders text with the matched characters in the accent color. This is the one allowed use of emerald in results. */
function Highlighted({ text, indices }: { text: string; indices: number[] }) {
  if (indices.length === 0) return <>{text}</>;
  const hit = new Set(indices);
  return (
    <>
      {Array.from(text).map((char, index) =>
        hit.has(index) ? (
          <span key={index} className="font-semibold text-accent">
            {char}
          </span>
        ) : (
          <span key={index}>{char}</span>
        ),
      )}
    </>
  );
}

/**
 * Cmd+K / Ctrl+K palette. Radix Dialog supplies the focus trap, Esc and focus restore; cmdk supplies the
 * listbox and keyboard model. The API supplies matches and facets; local matching only highlights suggestions.
 * Enter applies a filter to the directory, Tab cycles groups, Backspace on an empty input removes the last chip.
 */
export function CommandBar() {
  const { open, setOpen } = useCommandBar();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selected, setSelected] = useState("");

  const onDirectory = pathname === "/directory";
  const filters = onDirectory ? readFilters(params) : EMPTY_FILTERS;
  const chips = chipsOf(filters);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);
  const searchParams = writeFilters({ ...filters, q: debouncedQuery });
  searchParams.set("page_size", String(MAX_PER_GROUP));
  const remote = useDirectory(searchParams.toString(), open);
  const waiting = query.trim() !== debouncedQuery || remote.status === "loading";

  const items = useMemo<Item[]>(() => {
    if (!remote.data || waiting) return [];
    return [
      ...remote.data.facets.company.map(({ value: label }): Item => ({ id: makeId("company", label), group: "company", label })),
      ...remote.data.facets.role.map(({ value: label }): Item => ({ id: makeId("role", label), group: "role", label })),
      ...remote.data.facets.skill.map(({ value: label }): Item => ({ id: makeId("skill", label), group: "skill", label })),
      ...remote.data.items.map(
        (r): Item => ({
          id: makeId("referrer", r.username),
          group: "referrer",
          label: r.name,
          detail: `${r.title} · ${r.company}`,
          username: r.username,
        }),
      ),
    ];
  }, [remote.data, waiting]);

  const results = useMemo(() => {
    return GROUPS.map(({ key, heading }) => {
      const matched = items
        .filter((item) => item.group === key)
        // The server may match a referrer's title or tags rather than their name.
        .map((item) => ({ item, match: fuzzyMatch(query, item.label) ?? { indices: [], score: 1000 } }))
        .sort((a, b) => a.match.score - b.match.score)
        .slice(0, MAX_PER_GROUP);
      return { key, heading, matched };
    }).filter((group) => group.matched.length > 0);
  }, [items, query]);

  function close() {
    setOpen(false);
    setQuery("");
    setSelected("");
  }

  function apply(item: Item) {
    if (item.group === "referrer" && item.username) {
      navigate(`/u/${item.username}`);
    } else if (item.group !== "referrer") {
      const base = filters[item.group].includes(item.label) ? filters : toggleIn(filters, item.group, item.label);
      navigate(`/directory?${writeFilters(base)}`);
    }
    close();
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && query === "" && chips.length > 0) {
      event.preventDefault();
      navigate(`/directory?${writeFilters(withoutChip(filters, chips[chips.length - 1]))}`, { replace: true });
    }
  }

  /** Tab jumps to the first result of the next group; Shift+Tab goes back. Focus stays inside the dialog. */
  function onRootKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || results.length === 0) return;
    event.preventDefault();
    const current = results.findIndex((group) => group.matched.some((entry) => entry.item.id === selected));
    const step = event.shiftKey ? -1 : 1;
    const next = (current + step + results.length) % results.length;
    setSelected(results[next].matched[0].item.id);
  }

  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dialog-fade fixed inset-0 z-50 bg-black/70" />
        <RadixDialog.Content
          aria-describedby={undefined}
          className="dialog-fade fixed inset-0 z-50 flex flex-col border-edge bg-card lg:inset-auto lg:left-1/2 lg:top-[12vh] lg:max-h-[70dvh] lg:w-full lg:max-w-xl lg:-translate-x-1/2 lg:rounded-md lg:border"
        >
          <RadixDialog.Title className="sr-only">Search company, role, skill</RadixDialog.Title>
          <Command
            label="Search company, role, skill"
            shouldFilter={false}
            loop
            value={selected}
            onValueChange={setSelected}
            onKeyDown={onRootKeyDown}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex flex-wrap items-center gap-2 border-b border-edge px-3 py-2">
              {chips.map((chip) => (
                <button
                  key={`${chip.group}:${chip.value}`}
                  type="button"
                  onClick={() => navigate(`/directory?${writeFilters(withoutChip(filters, chip))}`, { replace: true })}
                  aria-label={`Remove filter ${chip.label}`}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2 font-mono text-xs text-ink transition-colors duration-150 hover:border-dim"
                >
                  {chip.label}
                  <X className="size-3" aria-hidden="true" />
                </button>
              ))}
              <Command.Input
                autoFocus
                value={query}
                onValueChange={setQuery}
                onKeyDown={onInputKeyDown}
                placeholder="Search company, role, skill"
                className="h-9 min-w-40 flex-1 bg-transparent text-sm text-ink placeholder:text-dim"
              />
              <RadixDialog.Close
                aria-label="Close search"
                className="flex size-9 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </RadixDialog.Close>
            </div>

            <Command.List className="min-h-0 flex-1 overflow-y-auto p-2">
              <Command.Empty className="px-3 py-8 text-center text-sm text-dim">
                {waiting ? "Searching..." : remote.status === "error" ? "Search is unavailable. Please retry." : `No matches for “${query.trim()}”.`}
                {remote.status === "error" && <button type="button" className="ml-2 underline" onClick={remote.retry}>Retry</button>}
              </Command.Empty>
              {results.map(({ key, heading, matched }) => (
                <Command.Group
                  key={key}
                  heading={heading}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-zinc-400"
                >
                  {matched.map(({ item, match }) => (
                    <Command.Item
                      key={item.id}
                      value={item.id}
                      onSelect={() => apply(item)}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm text-ink data-[selected=true]:bg-white/5"
                    >
                      <span className="truncate">
                        <Highlighted text={item.label} indices={match.indices} />
                      </span>
                      {item.detail && <span className="truncate text-xs text-dim">{item.detail}</span>}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>

            <p className="border-t border-edge px-3 py-2 font-mono text-xs text-dim">
              ↑↓ navigate&nbsp;&nbsp;↵ select&nbsp;&nbsp;tab groups&nbsp;&nbsp;esc close
            </p>
          </Command>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
