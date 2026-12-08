export type FacetGroup = {
  key: string;
  label: string;
  options: { value: string; count: number }[];
};

/** Stacked checkbox groups. Each option shows how many courses it would give. */
export function CatalogFilters({
  groups,
  selected,
  onToggle,
  onClear,
}: {
  groups: FacetGroup[];
  selected: Record<string, string[]>;
  onToggle: (key: string, value: string) => void;
  onClear: () => void;
}) {
  const active = Object.values(selected).flat().length;

  return (
    <div>
      <div className="flex h-6 items-center justify-between">
        <p className="text-caption font-medium">Filters</p>
        {active > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-caption text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Clear all
          </button>
        )}
      </div>

      {groups.map((group) => (
        <fieldset key={group.key} className="mt-4 border-t border-border pt-4">
          <legend className="float-left mb-2.5 w-full text-micro text-muted-foreground">
            {group.label}
          </legend>
          <div className="clear-both space-y-2">
            {group.options.map((option) => {
              const checked = selected[group.key].includes(option.value);
              return (
                <label key={option.value} className="flex items-center gap-2.5 text-caption">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={option.count === 0 && !checked}
                    onChange={() => onToggle(group.key, option.value)}
                    className="size-4 accent-signal"
                  />
                  <span className="flex-1">{option.value}</span>
                  <span className="text-micro text-muted-foreground tabular-nums">
                    {option.count}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
