import { ToggleRow } from "@/components/app/toggle-row";
import type { DirectoryFacets } from "@/lib/directory-api";
import {
  SPEED_OPTIONS,
  toggleIn,
  type DirectoryFilters,
  type ListGroup,
} from "@/lib/directory-filters";
import { sectionLabelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

const GROUPS: { key: ListGroup; label: string }[] = [
  { key: "company", label: "Company" },
  { key: "role", label: "Role family" },
  { key: "skill", label: "Skills" },
];

/**
 * Filter controls: company, role family, skills, response speed and the Active Referrer toggle.
 * Server facet counts cover all pages and exclude this group's selections while keeping other filters.
 * Rendered in the sticky rail on desktop and inside a bottom sheet on mobile, so `idPrefix` keeps ids unique.
 */
export function FilterPanel({
  filters,
  facets,
  loading,
  onChange,
  idPrefix,
}: {
  filters: DirectoryFilters;
  facets: DirectoryFacets;
  loading: boolean;
  onChange: (next: DirectoryFilters) => void;
  idPrefix: string;
}) {
  return (
    <div className="space-y-6">
      {GROUPS.map((group) => {
        const values = [...facets[group.key]];
        for (const selected of filters[group.key]) {
          if (!values.some((option) => option.value.toLowerCase() === selected.toLowerCase())) values.push({ value: selected, count: 0 });
        }
        return (
          <fieldset key={group.key} disabled={loading}>
            <legend className={cn(sectionLabelClass, "mb-2")}>{group.label}</legend>
            <ul className="space-y-0.5">
              {values.map(({ value, count }) => {
                const selected = filters[group.key].find((item) => item.toLowerCase() === value.toLowerCase());
                const checked = selected !== undefined;
                const id = `${idPrefix}-${group.key}-${value}`.replace(/\s+/g, "-").toLowerCase();
                return (
                  <li key={value}>
                    <label
                      htmlFor={id}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-white/5 lg:min-h-9",
                        count === 0 && !checked ? "text-dim" : "text-ink",
                      )}
                    >
                      <input
                        id={id}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onChange(toggleIn(filters, group.key, selected ?? value))}
                        className="size-4 shrink-0 accent-accent"
                      />
                      <span className="min-w-0 flex-1 truncate">{value}</span>
                      <span className="font-mono text-xs text-dim">{count}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}

      <fieldset disabled={loading}>
        <legend className={cn(sectionLabelClass, "mb-2")}>Response speed</legend>
        <p className="mb-2 text-xs text-dim">Average time to first acceptance or decline. Hidden and unknown times are excluded.</p>
        <ul className="space-y-0.5">
          {[{ value: null, label: "Any" }, ...SPEED_OPTIONS].map((option) => {
            const selected = filters.speed === option.value;
            const count = facets.speed.find((facet) => facet.value === option.value)?.count ?? 0;
            const id = `${idPrefix}-speed-${option.value ?? "any"}`;
            return (
              <li key={option.label}>
                <label
                  htmlFor={id}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-ink transition-colors duration-150 hover:bg-white/5 lg:min-h-9"
                >
                  <input
                    id={id}
                    type="radio"
                    name={`${idPrefix}-speed`}
                    checked={selected}
                    onChange={() => onChange({ ...filters, speed: option.value })}
                    className="size-4 shrink-0 accent-accent"
                  />
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  <span className="font-mono text-xs text-dim">{count}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="border-t border-edge">
        <ToggleRow
          id={`${idPrefix}-active`}
          label="Active Referrer only"
          description={`Referred someone in the last 30 days. ${facets.active.count} match the other filters.`}
          disabled={loading}
          checked={filters.active}
          onCheckedChange={(active) => onChange({ ...filters, active })}
        />
      </div>
    </div>
  );
}
