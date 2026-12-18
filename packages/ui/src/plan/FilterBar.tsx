import type { ComplianceItem } from "business-obligations";
import { useId } from "react";
import { Button, Input, Text, XStack, YStack } from "tamagui";
import { useI18n } from "../i18n/context";
import { ClearButton } from "../shared/ClearButton";
import { useControlMetrics, useControlProps } from "../shared/controls";
import {
  FACETS,
  JURISDICTIONS,
  NO_OBLIGATION_FILTERS,
  facetOptions,
  hasActiveFilters,
  itemMatches,
  type FacetKey,
  type ObligationFilters,
} from "./filters";

export interface FilterBarProps {
  /** The items the filters apply to; the counts on the choices are of these. */
  items: ComplianceItem[];
  /**
   * Items the filters apply to that are not counted (those that only may apply). They still add their level, type,
   * frequency and agency to the choices, so a filter never hides a value the list can show.
   */
  more?: ComplianceItem[];
  filters: ObligationFilters;
  onFilters: (filters: ObligationFilters) => void;
  /** Placeholder and accessible name of the search box; the obligations' by default. */
  searchLabel?: string;
}

/** A value the data has that the package has no name for (a new category, say) is shown as its own text, tidied. */
const humanize = (value: string) => {
  const spaced = value.replaceAll("_", " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

function SearchIcon() {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        position: "absolute",
        left: 12,
        top: "50%",
        marginTop: -8,
        color: "var(--placeholder-color)",
        pointerEvents: "none",
      }}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/**
 * The browser's own `<select>`, drawn like the package's inputs: it is light (no popover to load), keyboard and
 * screen reader ready, and the picker a phone shows for it is the one people know.
 */
function FacetSelect({
  id,
  value,
  allLabel,
  options,
  onChange,
}: {
  id: string;
  value: string;
  allLabel: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const metrics = useControlMetrics();
  const chosen = value !== "all";
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        style={{
          display: "block",
          width: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          height: metrics.height,
          appearance: "none",
          WebkitAppearance: "none",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          borderRadius: 8,
          border: `1px solid ${chosen ? "var(--accent-background)" : "var(--border-color)"}`,
          backgroundColor: "var(--background)",
          color: "var(--color)",
          fontFamily: "inherit",
          // 16px stops iOS zooming on focus; the end padding leaves room for the chevron
          fontSize: Math.max(16, metrics.fontSize),
          fontWeight: chosen ? 600 : 400,
          padding: "0 32px 0 12px",
        }}
      >
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        stroke="var(--placeholder-color)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: "absolute", right: 12, top: "50%", marginTop: -6, pointerEvents: "none" }}
      >
        <path d="M2.5 4.5 6 8l3.5-3.5" />
      </svg>
    </div>
  );
}

/**
 * The search box and filters shared by the obligations list and the launch plan. Which filters there are is read from
 * the items: a level, type, frequency or agency the items do not vary in is not offered, and one they gain later
 * appears with no change here. Room is left around the controls so their focus rings are not cut off by an
 * ancestor that clips.
 */
export function FilterBar({ items, more = [], filters, onFilters, searchLabel }: FilterBarProps) {
  const { m } = useI18n();
  const id = useId();
  const control = useControlProps();
  const label = searchLabel ?? m.searchObligations;
  const everything = [...items, ...more];
  const active = hasActiveFilters(filters);
  const countOf = (jurisdiction: string) =>
    items.filter((item) => itemMatches(item, { ...filters, jurisdiction })).length;
  const levels = JURISDICTIONS.filter((level) => everything.some((item) => item.jurisdiction === level));
  // A level with a single value is no choice, unless it is the one chosen (then it can be left).
  const showLevels = levels.length > 1 || filters.jurisdiction !== "all";

  const categories: Record<string, string> = m.categories;
  const frequencies: Record<string, string> = m.frequencies;
  const facetLabels = {
    category: {
      name: m.filterLabels.category,
      all: m.filterLabels.allCategories,
      text: (value: string) => categories[value] ?? humanize(value),
    },
    frequency: {
      name: m.filterLabels.frequency,
      all: m.filterLabels.allFrequencies,
      text: (value: string) => frequencies[value] ?? humanize(value),
    },
    authority: {
      name: m.filterLabels.authority,
      all: m.filterLabels.allAuthorities,
      text: (value: string) => value,
    },
  } satisfies Record<FacetKey, unknown>;
  const facets = FACETS.map(({ key }) => {
    const options = facetOptions(everything, filters, key);
    return { key, options, ...facetLabels[key] };
  }).filter(({ key, options }) => options.length > 1 || (filters[key] ?? "all") !== "all");

  return (
    // the padding and the margin cancel out: the room is for the focus rings, which would be clipped at the edge
    <YStack gap="3" padding={4} margin={-4} role="group" aria-label={label}>
      <YStack position="relative">
        <SearchIcon />
        <Input
          width="100%"
          placeholder={label}
          aria-label={label}
          value={filters.query}
          paddingLeft={36}
          paddingRight={filters.query ? 40 : undefined}
          height={control.height}
          fontSize={control.fontSize}
          onChangeText={(query) => {
            onFilters({ ...filters, query });
          }}
        />
        {filters.query !== "" && (
          <ClearButton
            label={m.clearFilters}
            onClear={() => {
              onFilters({ ...filters, query: "" });
            }}
          />
        )}
      </YStack>
      {(showLevels || facets.length > 0) && (
        <XStack gap="3" flexWrap="wrap" alignItems="flex-end">
          {showLevels && (
            <YStack gap="1" flexShrink={0} maxWidth="100%">
              <Text fontSize="xs" fontWeight="600" color="placeholder-color">
                {m.filterLabels.level}
              </Text>
              <XStack
                role="group"
                aria-label={m.filterLabels.level}
                backgroundColor="color-2"
                borderRadius="lg"
                padding={3}
                gap={2}
                flexWrap="wrap"
              >
                {(["all", ...levels] as const).map((key) => {
                  const selected = filters.jurisdiction === key;
                  const count = countOf(key);
                  return (
                    <Button
                      key={key}
                      size="sm"
                      borderRadius="md"
                      theme={selected ? "accent" : undefined}
                      variant="quiet"
                      backgroundColor={selected ? "background" : "transparent"}
                      borderWidth={1}
                      borderColor={selected ? "border-color" : "transparent"}
                      disabled={key !== "all" && !selected && count === 0}
                      aria-pressed={selected}
                      onPress={() => {
                        onFilters({ ...filters, jurisdiction: key });
                      }}
                    >
                      <Text fontWeight={selected ? "700" : "500"}>
                        {key === "all" ? m.all : m.jurisdictions[key]}{" "}
                        <Text opacity={0.7} fontSize="xs">
                          {count}
                        </Text>
                      </Text>
                    </Button>
                  );
                })}
              </XStack>
            </YStack>
          )}
          {facets.map(({ key, name, all, text, options }) => (
            <YStack key={key} gap="1" flexGrow={1} flexBasis={150} minWidth={0}>
              <Text
                render="label"
                htmlFor={`${id}-${key}`}
                fontSize="xs"
                fontWeight="600"
                color="placeholder-color"
              >
                {name}
              </Text>
              <FacetSelect
                id={`${id}-${key}`}
                value={filters[key] ?? "all"}
                allLabel={all}
                options={options.map(({ value, count }) => ({
                  value,
                  label: `${text(value)} (${String(count)})`,
                }))}
                onChange={(value) => {
                  onFilters({ ...filters, [key]: value });
                }}
              />
            </YStack>
          ))}
        </XStack>
      )}
      {active && (
        <XStack justifyContent="flex-end">
          <Button
            size="sm"
            variant="quiet"
            onPress={() => {
              onFilters({ ...NO_OBLIGATION_FILTERS });
            }}
          >
            {m.clearFilters}
          </Button>
        </XStack>
      )}
    </YStack>
  );
}
