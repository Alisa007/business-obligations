import type { LaunchPlan } from "business-obligations";
import { useState } from "react";
import { Paragraph, Text, XStack, YStack } from "tamagui";
import { WithLocale, useI18n } from "../i18n/context";
import type { Messages } from "../i18n/messages";
import { Chip, ExternalLink, Stat } from "../shared/primitives";
import { StepCard, stepCardId } from "./StepCard";
import { StepTree, stepLayers } from "./StepTree";
import { Fee, FeeNote } from "./chips";
import { FilterBar } from "./FilterBar";
import { JURISDICTIONS, itemMatches, withLevel, type ObligationFilters } from "./filters";
import { ConditionChip } from "./ConditionChip";
import type { ConditionalItem } from "./ObligationsList";

export interface LaunchListProps {
  plan: LaunchPlan;
  costs?: { oneTime: number; annual: number; unconfirmed?: number };
  /**
   * Items that apply only under conditions not yet known (see `ObligationsListProps.conditional`). Shown after the
   * phases, grouped by level (city first), each with what would bring it in; they have no checkbox.
   */
  conditional?: ConditionalItem[];
  /** Steps done (ids). Without `onToggle`, only the steps done at first: the list then keeps them itself. */
  done?: ReadonlySet<string>;
  /**
   * Show the dates, progress and fees above the phases (default). Pass `false` when a `PlanSummary` shows them, so
   * the same figures are not repeated.
   */
  summary?: boolean;
  /**
   * Shows the same search and filters as `ObligationsList` above the steps (the host keeps the filters, so both lists can
   * share them). Without both props there are no filters.
   */
  filters?: ObligationFilters;
  onFilters?: (filters: ObligationFilters) => void;
  /**
   * Called when a step's box is pressed; the host then updates `done` (and saves it). Without it the boxes still work,
   * but the steps done are forgotten when the page is left.
   */
  onToggle?: (id: string, checked: boolean) => void;
  /**
   * Called with the profile field when a condition of a conditional item is pressed. By default the page's
   * `ProfileForm` is opened at the input that answers it (see `focusProfileField`).
   */
  onEditField?: (field: string) => void;
  /**
   * Language of the interface text and of dates, numbers and relative times: "en" (default) or "es", or any other
   * locale tag together with `messages`. Text from the data is translated separately, with `localizePlan`.
   */
  locale?: string;
  /** Interface text for a language the package does not bundle. */
  messages?: Messages;
}

export function LaunchList(props: LaunchListProps) {
  return (
    <WithLocale locale={props.locale} messages={props.messages}>
      <LaunchListBody {...props} />
    </WithLocale>
  );
}

function LaunchListBody({
  plan,
  costs,
  conditional = [],
  done: doneProp,
  summary = true,
  onToggle,
  onEditField,
  filters,
  onFilters,
}: LaunchListProps) {
  const { m, money, date, relativeDays } = useI18n();
  // "in 55 days" alone is wrong for anyone reading a copy later, so the note says which date it counts from.
  const fromStart = (value: string | undefined) => {
    const relative = relativeDays(value, plan.startDate);
    return relative && plan.startDate ? m.fromDate(relative, date(plan.startDate)) : undefined;
  };
  // A box that looks pressable has to change when it is pressed, even if the host keeps nothing.
  const [own, setOwn] = useState<ReadonlySet<string>>(() => new Set());
  // The host's set wins when it gives one; otherwise the box follows what was pressed here, whether or not the host
  // also hears of it through `onToggle`.
  const done = doneProp ?? own;
  const toggle = (id: string, checked: boolean) => {
    onToggle?.(id, checked);
    if (!doneProp) {
      setOwn((prev) => {
        const next = new Set(prev);
        if (checked) {
          next.add(id);
        } else {
          next.delete(id);
        }
        return next;
      });
    }
  };
  const completed = plan.steps.filter((step) => done.has(step.item.id)).length;
  const byId = new Map(plan.steps.map((step) => [step.item.id, step.item]));
  // in the order the tree shows them, so "next" is the first card on screen that is not done
  const next = stepLayers(plan.steps)
    .flat()
    .find((step) => !done.has(step.item.id));
  // Each phase is named with the time the plan allows for it, which is what adds up to the ready date.
  const phaseTitles = new Map(
    plan.phases.map((phase) => {
      const days = phase.end ? Math.round((Date.parse(phase.end) - Date.parse(phase.start)) / 86_400_000) : 0;
      return [phase.id, days > 0 ? `${phase.title} · ${m.phaseDays(days)}` : phase.title];
    }),
  );
  // Steps left out by the filters are out of the tree; the progress above still counts the whole plan.
  const filtering = Boolean(filters && onFilters);
  const level =
    filters &&
    withLevel([...plan.steps.map((step) => step.item), ...conditional.map(({ item }) => item)], filters);
  const visibleSteps = level ? plan.steps.filter((step) => itemMatches(step.item, level)) : plan.steps;
  const visibleConditional = level ? conditional.filter(({ item }) => itemMatches(item, level)) : conditional;
  return (
    <YStack gap="4">
      {filters && onFilters && (
        <FilterBar
          items={plan.steps.map((step) => step.item)}
          more={conditional.map(({ item }) => item)}
          filters={filters}
          onFilters={onFilters}
          searchLabel={m.searchSteps}
        />
      )}
      {summary && (
        <XStack flexWrap="wrap" gap="3">
          <Stat
            label={m.fileFormation}
            value={date(plan.formationDate)}
            note={fromStart(plan.formationDate)}
          />
          <Stat label={m.readyToOperate} value={date(plan.readyDate)} note={fromStart(plan.readyDate)} />
          <Stat
            label={m.progress}
            value={`${String(completed)} / ${String(plan.steps.length)}`}
            note={onToggle ? m.savedInBrowser : undefined}
          />
          {costs && (
            <Stat
              label={m.knownFees}
              value={
                costs.oneTime > 0 ? (
                  <>
                    {money(costs.oneTime)} <Text fontSize="sm">{m.oneTime}</Text>
                  </>
                ) : (
                  m.noConfirmedFees
                )
              }
              note={
                [
                  costs.annual > 0 ? m.perYear(money(costs.annual)) : undefined,
                  costs.unconfirmed ? m.unconfirmedFees(costs.unconfirmed) : undefined,
                ]
                  .filter(Boolean)
                  .join(" · ") || undefined
              }
            />
          )}
        </XStack>
      )}
      {/* Only once something is done: an empty track looks like a scrollbar, and the Progress figure above says 0 already. */}
      {summary && completed > 0 && (
        <YStack
          role="progressbar"
          aria-label={m.progress}
          aria-valuemin={0}
          aria-valuemax={plan.steps.length}
          aria-valuenow={completed}
          height={6}
          backgroundColor="color-3"
          borderRadius="full"
          overflow="hidden"
        >
          <XStack
            height="100%"
            width={`${String((completed / plan.steps.length) * 100)}%`}
            backgroundColor="accent-background"
          />
        </YStack>
      )}
      {!summary && plan.steps.length > 0 && (
        // stays at the top while the steps scroll, so the progress is always in view
        <YStack
          position="sticky"
          top={0}
          zIndex={1}
          gap="1.5"
          paddingVertical="2"
          backgroundColor="background"
        >
          <XStack justifyContent="space-between" gap="3" flexWrap="wrap">
            <Text fontSize="sm" fontWeight="600">
              {m.summary.plan.stepsDone(completed, plan.steps.length)}
            </Text>
            {next && (
              <Text fontSize="sm" color="placeholder-color">
                {m.nextStep}:{" "}
                <a href={`#${stepCardId(next.item.id)}`} style={{ color: "inherit" }}>
                  {next.action ?? next.item.title}
                </a>
              </Text>
            )}
          </XStack>
          <YStack
            role="progressbar"
            aria-label={m.progress}
            aria-valuemin={0}
            aria-valuemax={plan.steps.length}
            aria-valuenow={completed}
            height={6}
            backgroundColor="color-3"
            borderRadius="full"
            overflow="hidden"
          >
            <XStack
              height="100%"
              width={`${String((completed / plan.steps.length) * 100)}%`}
              backgroundColor="accent-background"
            />
          </YStack>
        </YStack>
      )}
      {filtering && visibleSteps.length === 0 && visibleConditional.length === 0 && (
        <Text color="placeholder-color">{m.noMatch}</Text>
      )}
      <StepTree
        steps={visibleSteps}
        done={done}
        renderStep={(step, showAfter) => (
          <StepCard
            step={step}
            phaseTitle={phaseTitles.get(step.phase) ?? ""}
            planStart={plan.startDate}
            titleOf={(id) => byId.get(id)?.title}
            checked={done.has(step.item.id)}
            isNext={step.item.id === next?.item.id}
            showAfter={showAfter}
            onToggle={(checked) => {
              toggle(step.item.id, checked);
            }}
          />
        )}
      />
      {visibleConditional.length > 0 && (
        // Always on the page, like the obligations list: what may apply, grouped by level, after the steps.
        <YStack gap="2">
          <XStack gap="2" alignItems="center" paddingTop="3" flexWrap="wrap">
            <Text render="h2" fontSize="lg" fontWeight="600" margin={0}>
              {m.conditionalHeading}
            </Text>
            <Chip tone="warn" outline>
              {visibleConditional.length}
            </Chip>
          </XStack>
          <Paragraph fontSize="sm" color="placeholder-color">
            {m.conditionalNote}
          </Paragraph>
          {JURISDICTIONS.map((jurisdiction) => {
            const group = visibleConditional.filter(({ item }) => item.jurisdiction === jurisdiction);
            if (!group.length) {
              return null;
            }
            return (
              <YStack key={jurisdiction} gap="2">
                {group.map(({ item, when }) => (
                  <YStack
                    key={item.id}
                    gap="2"
                    padding="3"
                    borderWidth={1}
                    borderColor="border-color"
                    borderRadius="lg"
                    backgroundColor="background"
                  >
                    <XStack gap="3" alignItems="flex-start" justifyContent="space-between">
                      <YStack gap="0.5" flex={1} minWidth={0}>
                        <Text fontWeight="600">
                          <ExternalLink url={item.url}>{item.title}</ExternalLink>
                        </Text>
                        <Text fontSize="sm" color="placeholder-color">
                          {item.authority} · {m.frequencies[item.frequency]}
                        </Text>
                      </YStack>
                      <Fee item={item} />
                    </XStack>
                    <FeeNote item={item} />
                    {/* what would bring it into the plan: each condition leads to the input that answers it */}
                    <ConditionChip when={when} onEditField={onEditField} />
                  </YStack>
                ))}
              </YStack>
            );
          })}
        </YStack>
      )}
    </YStack>
  );
}
