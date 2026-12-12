import type { ComplianceItem, LaunchStep } from "business-obligations";
import { Label, Text, XStack, YStack } from "tamagui";
import { useI18n } from "../i18n/context";
import { CheckBox } from "../shared/CheckBox";
import { Disclosure } from "../shared/Disclosure";
import { Chip, ExternalLink } from "../shared/primitives";
import { host } from "../shared/url";
import { Confidence, Fee, FeeNote } from "./chips";

/** The id of a step's card, for links to it. */
export const stepCardId = (itemId: string) => `step-card-${itemId}`;

function CheckStep({
  id,
  item,
  title = item.title,
  checked,
  onChange,
}: {
  id: string;
  item: ComplianceItem;
  /** What the step is called in the plan, when that is not the item's own title. */
  title?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <XStack gap="3" alignItems="flex-start" paddingVertical="1" opacity={checked ? 0.6 : 1}>
      <CheckBox
        id={id}
        checked={checked}
        onChange={() => {
          onChange(!checked);
        }}
      />
      <Label htmlFor={id} flex={1} minWidth={0} cursor="pointer">
        <YStack gap="1" flexShrink={1} minWidth={0}>
          <Text fontWeight="600" textDecorationLine={checked ? "line-through" : "none"}>
            <ExternalLink url={item.url}>{title}</ExternalLink>
          </Text>
          <Text fontSize="sm" color="placeholder-color">
            {item.authority}
          </Text>
        </YStack>
      </Label>
    </XStack>
  );
}

/**
 * One step of the launch plan as a card: when it is due, what it is, what it costs, when it is done, and the details
 * on request. The step to do next is marked and has its details open.
 */
export function StepCard({
  step,
  phaseTitle,
  planStart,
  titleOf,
  checked,
  isNext,
  showAfter,
  onToggle,
}: {
  step: LaunchStep;
  /** The phase the step belongs to, shown as a small label: the plan is not grouped by it. */
  phaseTitle: string;
  planStart: string;
  titleOf: (id: string) => string | undefined;
  checked: boolean;
  isNext: boolean;
  /** Names what the step waits for, because the line above the card does not say it on its own. */
  showAfter: boolean;
  onToggle: (checked: boolean) => void;
}) {
  const { m, date, relativeDays } = useI18n();
  const needs = step.dependsOn
    .map((id) => titleOf(id))
    .filter((title): title is string => Boolean(title))
    .slice(0, 3);
  // Deadline prose does not make a phase-end planning target a legal date.
  // A one-time filing's due date is the law's, even when it falls after the planned date.
  const statutoryDate = step.estimatedDeadline
    ? undefined
    : (step.legalDeadline ??
      (step.item.frequency === "once" || (step.phase === "operate" && step.target === step.item.nextDue)
        ? step.item.nextDue
        : undefined));
  // The form, how it is filed and how long it takes: what to have ready before starting.
  const how = [
    step.item.formId ? m.form(step.item.formId) : undefined,
    step.item.filingMethod?.length
      ? step.item.filingMethod.map((method) => m.filingMethods[method]).join(", ")
      : undefined,
  ].filter(Boolean);
  const provenance = step.item.provenance as ComplianceItem["provenance"] | undefined;
  const settled = provenance?.confidence === "checked" && !provenance.stale;
  return (
    <YStack
      // the "Next" line of the sticky progress strip links here; the margin keeps the card clear of that strip
      id={stepCardId(step.item.id)}
      scrollMarginTop={88}
      gap="2"
      padding="3"
      borderWidth={isNext ? 2 : 1}
      borderColor={isNext ? "accent-background" : "border-color"}
      borderRadius="lg"
      backgroundColor="background"
    >
      {isNext && (
        <XStack gap="2" alignItems="center" flexWrap="wrap" paddingLeft="8">
          <Chip tone="info">{m.nextStep}</Chip>
        </XStack>
      )}
      <CheckStep
        id={`step-${step.item.id}`}
        item={step.item}
        title={step.action}
        checked={checked}
        onChange={onToggle}
      />
      <XStack flexWrap="wrap" gap="1.5" paddingLeft="8">
        <Chip>{m.jurisdictions[step.item.jurisdiction]}</Chip>
        <Fee item={step.item} showMissing />
        {/* Red is for a statutory date only; a planning estimate never gets a due chip. */}
        {statutoryDate ? (
          <Chip outline tone="bad">
            {m.dueShort(`${date(statutoryDate)} · ${relativeDays(statutoryDate, planStart)}`)}
          </Chip>
        ) : (
          <Chip>{m.frequencies[step.item.frequency]}</Chip>
        )}
        <Chip>{phaseTitle}</Chip>
        {/* A warning about the data is never tucked away; "checked" is, with the rest. */}
        {!settled && <Confidence item={step.item} />}
      </XStack>
      <FeeNote item={step.item} indent />
      <YStack gap="1" paddingLeft="8">
        {step.item.processingTime && (
          <Text fontSize="sm" color="placeholder-color">
            <Text fontSize="sm" fontWeight="600" color="placeholder-color">
              {m.takes}:{" "}
            </Text>
            {step.item.processingTime}
          </Text>
        )}
        {showAfter && needs.length > 0 && (
          <Text fontSize="sm" color="placeholder-color">
            {m.after} {needs.join("; ")}
          </Text>
        )}
        <XStack gap="3" flexWrap="wrap">
          <Text fontSize="sm" color="placeholder-color">
            <Text fontSize="sm" fontWeight="600" color="placeholder-color">
              {m.doneWhenLabel}:{" "}
            </Text>
            {m.doneWhen[step.item.category]}
          </Text>
          {step.item.url[0] && (
            <Text fontSize="sm">
              <ExternalLink url={step.item.url[0]}>{m.goTo(host(step.item.url[0]))}</ExternalLink>
            </Text>
          )}
        </XStack>
      </YStack>
      <Disclosure label={m.stepDetails} defaultOpen={isNext} indent={28}>
        <YStack gap="2" marginTop="2">
          {(step.item.description || how.length > 0) && (
            <YStack gap="1">
              <Text fontSize="xs" fontWeight="700" color="placeholder-color" textTransform="uppercase">
                {m.whatYouNeed}
              </Text>
              {step.item.description ? <Text fontSize="sm">{step.item.description}</Text> : null}
              {how.length > 0 && (
                <Text fontSize="sm" color="placeholder-color">
                  {how.join(" · ")}
                </Text>
              )}
            </YStack>
          )}
          {statutoryDate && (
            <Text fontSize="sm" color="placeholder-color">
              {m.triggeredBy(step.item.reason, step.item.deadline)}
            </Text>
          )}
          <XStack flexWrap="wrap" gap="1.5">
            {statutoryDate && <Chip>{m.frequencies[step.item.frequency]}</Chip>}
            {settled && <Confidence item={step.item} />}
          </XStack>
        </YStack>
      </Disclosure>
    </YStack>
  );
}
