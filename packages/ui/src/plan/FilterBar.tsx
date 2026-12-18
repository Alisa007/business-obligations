import type { ComplianceItem } from "business-obligations";
import { Button, Input, XStack, YStack } from "tamagui";
import { useI18n } from "../i18n/context";
import { ClearButton } from "../shared/ClearButton";
import { useControlProps } from "../shared/controls";
import { SegmentedTabs } from "../shared/SegmentedTabs";
import {
  JURISDICTIONS,
  NO_OBLIGATION_FILTERS,
  hasActiveFilters,
  itemMatches,
  withLevel,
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
 * The search box and filters shared by the obligations list and the launch plan. The levels offered are read from
 * the items: one the items do not have is not offered, and one they gain later appears with no change here. Room is left around the controls so their focus rings are not cut off by an
 * ancestor that clips.
 */
export function FilterBar({ items, more = [], filters, onFilters, searchLabel }: FilterBarProps) {
  const { m } = useI18n();
  const control = useControlProps();
  const label = searchLabel ?? m.searchObligations;
  const everything = [...items, ...more];
  const active = hasActiveFilters(filters);
  const chosen = withLevel(everything, filters).jurisdiction;
  const countOf = (jurisdiction: string) =>
    items.filter((item) => itemMatches(item, { ...filters, jurisdiction })).length;
  const levels = JURISDICTIONS.filter((level) => everything.some((item) => item.jurisdiction === level));
  // A level with a single value is no choice, unless it is the one chosen (then it can be left).
  const showLevels = levels.length > 1 || chosen !== "all";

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
      {(showLevels || active) && (
        // one line: the levels, and Clear filters at the end of the same line (it wraps below only when there is no room)
        <XStack gap="3" alignItems="center" justifyContent="space-between" flexWrap="wrap">
          {showLevels && (
            <SegmentedTabs
              label={m.filterLabels.level}
              transparent
              compact
              hasPanel={false}
              value={chosen}
              onChange={(key) => {
                onFilters({ ...filters, jurisdiction: key });
              }}
              tabs={([...levels, "all"] as const).map((key) => {
                const count = countOf(key);
                return {
                  id: key,
                  label: key === "all" ? m.all : m.jurisdictions[key],
                  badge: count,
                  disabled: key !== "all" && chosen !== key && count === 0,
                };
              })}
            />
          )}
          {active && (
            <Button
              size="sm"
              variant="quiet"
              marginLeft="auto"
              onPress={() => {
                onFilters({ ...NO_OBLIGATION_FILTERS });
              }}
            >
              {m.clearFilters}
            </Button>
          )}
        </XStack>
      )}
    </YStack>
  );
}
