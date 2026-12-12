import type { ComplianceItem } from "business-obligations";
import { Button, Input, Text, XStack, YStack } from "tamagui";
import { WithLocale, useI18n } from "../i18n/context";
import type { Messages } from "../i18n/messages";
import { Disclosure } from "../shared/Disclosure";
import { Chip } from "../shared/primitives";
import { CompactGroup, type LevelLink } from "./CompactGroup";
import { ConditionChip } from "./ConditionChip";
import { ObligationCard } from "./ObligationCard";
import { isSoon } from "./items";
import {
  JURISDICTIONS,
  NO_OBLIGATION_FILTERS,
  filterObligations,
  itemMatches,
  type ObligationFilters,
} from "./filters";

/**
 * An item that is not in the list now, but would be if details left blank turned out a certain way: for each such
 * profile field, the values that would bring it in (from `analyzeInputs`, then `evaluate` with that value).
 */
export interface ConditionalItem {
  item: ComplianceItem;
  when: { field: string; values: unknown[] }[];
}

export interface ObligationsListProps {
  items: ComplianceItem[];
  /** Items that apply only under conditions not yet known. Shown in their own section after the others. */
  conditional?: ConditionalItem[];
  asOf: string;
  filters: ObligationFilters;
  onFilters: (filters: ObligationFilters) => void;
  /**
   * Called with the profile field when a condition of a conditionally applicable item is pressed. By default the page's
   * `ProfileForm` is opened at the input that answers it (see `focusProfileField`).
   */
  onEditField?: (field: string) => void;
  /**
   * Levels to show in short, as rows of one box instead of a card each. For a city's page that is usually
   * `["county", "state", "federal"]`. By default every item has a full card.
   */
  compactLevels?: readonly ComplianceItem["jurisdiction"][];
  /** Under a compact level, a link to the page that has that level in full. */
  levelLinks?: Partial<Record<ComplianceItem["jurisdiction"], LevelLink>>;
  /**
   * How to group the list: by `"level"` (city, county, state, federal; the default) or by `"date"` (overdue, the next
   * 30 days, later, and recurring items with no fixed date). Compact levels apply to the level grouping only.
   */
  groupBy?: "level" | "date";
  /** See `LaunchListProps.locale`. */
  locale?: string;
  /** See `LaunchListProps.messages`. */
  messages?: Messages;
}

export function ObligationsList(props: ObligationsListProps) {
  return (
    <WithLocale locale={props.locale} messages={props.messages}>
      <ObligationsListBody {...props} />
    </WithLocale>
  );
}

type DateGroupKey = keyof Messages["dateGroups"];

const dueOrder = (a: ComplianceItem, b: ComplianceItem) =>
  (a.nextDue ?? "9999-12-31").localeCompare(b.nextDue ?? "9999-12-31") ||
  JURISDICTIONS.indexOf(a.jurisdiction) - JURISDICTIONS.indexOf(b.jurisdiction);

/** Splits the items by when they are next due, soonest first; empty groups are left out. */
function dateGroups(items: ComplianceItem[], asOf: string) {
  const keyOf = (item: ComplianceItem): DateGroupKey =>
    !item.nextDue
      ? // no date: a duty to keep in place, something that happens, or a periodic one with no date yet
        item.frequency === "ongoing"
        ? "ongoing"
        : item.frequency === "per_event"
          ? "event"
          : "undated"
      : item.nextDue < asOf
        ? "overdue"
        : isSoon(item.nextDue, asOf)
          ? "soon"
          : "later";
  return (["overdue", "soon", "later", "undated", "event", "ongoing"] as const)
    .map((key) => ({ key, group: items.filter((item) => keyOf(item) === key).sort(dueOrder) }))
    .filter(({ group }) => group.length > 0);
}

function ObligationsListBody({
  items,
  conditional = [],
  asOf,
  filters,
  onFilters,
  onEditField,
  compactLevels,
  levelLinks,
  groupBy = "level",
}: ObligationsListProps) {
  const { m, tag } = useI18n();
  const month = (iso: string) =>
    new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  const filtered = filterObligations(items, filters);
  const shownConditional = conditional.filter(({ item }) => itemMatches(item, filters));
  // The first obligation shown starts open, so the list opens on an example of what a card holds.
  const firstId =
    groupBy === "date"
      ? dateGroups(filtered, asOf)[0]?.group[0]?.id
      : JURISDICTIONS.flatMap((level) =>
          compactLevels?.includes(level)
            ? []
            : filtered.filter((item) => item.jurisdiction === level).sort(dueOrder),
        )[0]?.id;
  const titleById = new Map(items.map((item) => [item.id, item.title]));
  const count = (jurisdiction: string) =>
    items.filter((item) => itemMatches(item, { ...filters, jurisdiction })).length;
  const conditionalCount = (jurisdiction: string) =>
    shownConditional.filter(({ item }) => item.jurisdiction === jurisdiction).length;
  const availableJurisdictions = JURISDICTIONS.filter(
    (jurisdiction) =>
      items.some((item) => item.jurisdiction === jurisdiction) ||
      conditional.some(({ item }) => item.jurisdiction === jurisdiction),
  );
  const hasFilters = filters.jurisdiction !== "all" || filters.query !== "";
  const clearFilters = () => {
    onFilters({ ...NO_OBLIGATION_FILTERS });
  };
  return (
    <YStack gap="3">
      <XStack gap="3" flexWrap="wrap" alignItems={"flex-end"}>
        <Input
          flex={1}
          flexBasis={220}
          placeholder={m.searchObligations}
          aria-label={m.searchObligations}
          value={filters.query}
          onChangeText={(query) => {
            onFilters({ ...filters, query });
          }}
        />
      </XStack>
      <XStack gap="1.5" flexWrap="wrap">
        {(["all", ...availableJurisdictions] as const).map((key) => (
          <Button
            key={key}
            size="sm"
            theme={filters.jurisdiction === key ? "accent" : undefined}
            disabled={count(key) + conditionalCount(key) === 0 && key !== "all"}
            onPress={() => {
              onFilters({ ...filters, jurisdiction: key });
            }}
            aria-pressed={filters.jurisdiction === key}
          >
            {key === "all" ? m.all : m.jurisdictions[key]} {key === "all" ? filtered.length : count(key)}
          </Button>
        ))}
        {hasFilters && (
          <Button size="sm" onPress={clearFilters} marginLeft="auto">
            {m.clearFilters}
          </Button>
        )}
      </XStack>
      {groupBy === "date" && (
        <Text fontSize="sm" color="placeholder-color">
          {m.dateNote}
        </Text>
      )}
      {groupBy === "level" && shownConditional.length > 0 && (
        <Text fontSize="sm" color="placeholder-color">
          {m.conditionalNote}
        </Text>
      )}
      {filtered.length === 0 && shownConditional.length === 0 ? (
        <Text color="placeholder-color">{m.noMatch}</Text>
      ) : groupBy === "date" ? (
        <>
          {dateGroups(filtered, asOf).map(({ key, group }) => (
            <YStack key={key}>
              <XStack gap="2" alignItems="center" paddingTop="3" paddingBottom="1" flexWrap="wrap">
                <Text render="h2" fontSize="lg" fontWeight="600" margin={0}>
                  {m.dateGroups[key]}
                </Text>
                <Chip tone={key === "overdue" ? "bad" : "info"}>{group.length}</Chip>
              </XStack>
              <YStack gap="3">
                {group.map((item, index) => {
                  // inside "Later", a heading for each month the dates fall in
                  const heading =
                    key === "later" &&
                    item.nextDue &&
                    item.nextDue.slice(0, 7) !== group[index - 1]?.nextDue?.slice(0, 7)
                      ? month(item.nextDue)
                      : undefined;
                  return (
                    <YStack key={item.id} gap="2">
                      {heading && (
                        <Text fontSize="sm" fontWeight="600" color="placeholder-color" paddingTop="1">
                          {heading}
                        </Text>
                      )}
                      <ObligationCard
                        item={item}
                        asOf={asOf}
                        titleOf={(id) => titleById.get(id)}
                        showLevel
                        defaultOpen={item.id === firstId}
                      />
                    </YStack>
                  );
                })}
              </YStack>
            </YStack>
          ))}
          {shownConditional.length > 0 && (
            <YStack>
              <XStack gap="2" alignItems="center" paddingTop="3" paddingBottom="1" flexWrap="wrap">
                <Text render="h2" fontSize="lg" fontWeight="600" margin={0}>
                  {m.conditionalHeading}
                </Text>
                <Chip tone="warn" outline>
                  {shownConditional.length}
                </Chip>
              </XStack>
              {/* closed until opened, but in the page: the cards are many and only some will apply */}
              <Disclosure label={m.showConditional(shownConditional.length)}>
                <Text fontSize="sm" color="placeholder-color" paddingTop="2" paddingBottom="2">
                  {m.conditionalNote}
                </Text>
                <YStack gap="3">
                  {[...shownConditional]
                    .sort((a, b) => dueOrder(a.item, b.item))
                    .map(({ item, when }) => (
                      <YStack key={item.id} opacity={0.8}>
                        <ObligationCard
                          item={item}
                          asOf={asOf}
                          titleOf={(id) => titleById.get(id)}
                          showLevel
                          note={
                            <XStack gap="1.5" flexWrap="wrap">
                              <ConditionChip when={when} onEditField={onEditField} />
                            </XStack>
                          }
                        />
                      </YStack>
                    ))}
                </YStack>
              </Disclosure>
            </YStack>
          )}
        </>
      ) : (
        JURISDICTIONS.map((jurisdiction) => {
          const byDue = (a: ComplianceItem, b: ComplianceItem) =>
            (a.nextDue ?? "9999-12-31").localeCompare(b.nextDue ?? "9999-12-31");
          const group = filtered.filter((item) => item.jurisdiction === jurisdiction).sort(byDue);
          // Items that may apply stay in the group of the level that requires them, after the ones that do apply.
          const maybe = shownConditional
            .filter(({ item }) => item.jurisdiction === jurisdiction)
            .sort((a, b) => byDue(a.item, b.item));
          if (!group.length && !maybe.length) {
            return null;
          }
          return (
            <YStack key={jurisdiction}>
              <XStack gap="2" alignItems="center" paddingTop="3" paddingBottom="1" flexWrap="wrap">
                <Text render="h2" fontSize="lg" fontWeight="600" margin={0}>
                  {m.jurisdictions[jurisdiction]}
                </Text>
                <Chip tone="info">{group.length}</Chip>
                {maybe.length > 0 && (
                  <Chip tone="warn" outline>
                    +{maybe.length} {m.conditionalHeading.toLowerCase()}
                  </Chip>
                )}
              </XStack>
              {compactLevels?.includes(jurisdiction) ? (
                <CompactGroup
                  items={group}
                  maybe={maybe}
                  asOf={asOf}
                  link={levelLinks?.[jurisdiction]}
                  onEditField={onEditField}
                />
              ) : (
                <YStack gap="3">
                  {group.map((item) => (
                    <ObligationCard
                      key={item.id}
                      item={item}
                      asOf={asOf}
                      titleOf={(id) => titleById.get(id)}
                      defaultOpen={item.id === firstId}
                    />
                  ))}
                  {maybe.map(({ item, when }) => (
                    <YStack key={item.id} opacity={0.8}>
                      <ObligationCard
                        item={item}
                        asOf={asOf}
                        titleOf={(id) => titleById.get(id)}
                        note={
                          <XStack gap="1.5" flexWrap="wrap">
                            <ConditionChip when={when} onEditField={onEditField} />
                          </XStack>
                        }
                      />
                    </YStack>
                  ))}
                </YStack>
              )}
            </YStack>
          );
        })
      )}
    </YStack>
  );
}
