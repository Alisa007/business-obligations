import type { ReactNode } from "react";
import { describeFee, describePenalty, type ComplianceItem, type Condition } from "business-obligations";
import { Paragraph, Text, XStack, YStack } from "tamagui";
import { useI18n } from "../i18n/context";
import type { Messages } from "../i18n/messages";
import { Collapse } from "../shared/Collapse";
import { Chip, ExternalLink } from "../shared/primitives";
import { host } from "../shared/url";
import { Confidence, Fee, FeeNote } from "./chips";
import { isSoon } from "./items";

function ObligationDetails({
  item,
  titleOf,
}: {
  item: ComplianceItem;
  titleOf: (id: string) => string | undefined;
}) {
  const { m, money, date } = useI18n();
  const rows: [string, ReactNode][] = [[m.whyItApplies, item.reason]];
  rows.push([
    m.feeLabel,
    item.cost
      ? item.cost.amount !== undefined
        ? money(item.cost.amount)
        : describeFee(item.cost)
      : m.notListed,
  ]);
  if (item.preemptedBy) {
    rows.push([m.replacedBy, titleOf(item.preemptedBy) ?? item.preemptedBy]);
  }
  if (item.appliesWhen) {
    rows.push([m.appliesWhen, describeCondition(m, item.appliesWhen)]);
  }
  if (item.unless) {
    rows.push([m.unless, describeCondition(m, item.unless)]);
  }
  if (item.exemptions?.length) {
    rows.push([m.exceptions, item.exemptions.join("; ")]);
  }
  rows.push([m.authority, <ExternalLink url={item.url}>{item.authority}</ExternalLink>]);
  const how = [
    item.formId ? m.form(item.formId) : undefined,
    item.filingMethod?.length
      ? item.filingMethod.map((method) => m.filingMethods[method] ?? method).join(", ")
      : undefined,
    item.processingTime,
  ].filter(Boolean);
  if (how.length) {
    rows.push([m.howToFile, how.join(" · ")]);
  }
  if (item.renewal) {
    rows.push([m.renewal, item.renewal]);
  }
  rows.push([m.ifLate, item.penalty ? describePenalty(item.penalty) : m.notListed]);
  const provenance = item.provenance;
  if (provenance?.sources.length) {
    // The same page can be listed twice (React needs unique keys), so keep the first of each address.
    const listed =
      provenance.sourceDetails ??
      provenance.sources.map((url) => ({ url, kind: "agency_page" as const, archiveUrl: "" }));
    const sources = listed.filter(
      (source, index) => listed.findIndex((other) => other.url === source.url) === index,
    );
    rows.push([
      m.sources,
      <>
        {sources.slice(0, 3).map((source, index) => (
          <span key={source.url}>
            {index > 0 && "; "}
            <ExternalLink url={source.url}>{host(source.url)}</ExternalLink>
            {source.kind === "pdf" ? m.pdf : ""}
            {source.archiveUrl ? (
              <>
                {" "}
                (<ExternalLink url={source.archiveUrl}>{m.archivedCopy}</ExternalLink>)
              </>
            ) : null}
          </span>
        ))}
      </>,
    ]);
  }
  if (provenance) {
    rows.push([
      m.data,
      `${provenance.confidence === "checked" && provenance.checkedOn ? m.checkedAgainst(date(provenance.checkedOn)) : m.compiledFrom(provenance.compiledOn ? date(provenance.compiledOn) : undefined)}${provenance.reviewBy ? `. ${provenance.stale ? m.reviewOverdueSince(date(provenance.reviewBy)) : m.reviewDueBy(date(provenance.reviewBy))}.` : ""}`,
    ]);
  }
  if (item.feedbackUrl) {
    rows.push([m.seeAnError, <ExternalLink url={item.feedbackUrl}>{m.reportIt}</ExternalLink>]);
  }
  return (
    <YStack gap="2" paddingBottom="2">
      <Paragraph>{item.description}</Paragraph>
      {rows.map(([label, value]) => (
        <XStack key={label} gap="1" columnGap="4" flexWrap="wrap">
          <Text fontSize="sm" fontWeight="600" width={130}>
            {label}
          </Text>
          <Text fontSize="sm" flex={1} flexBasis={200} flexShrink={1} minWidth={0}>
            {value}
          </Text>
        </XStack>
      ))}
    </YStack>
  );
}

export function ObligationCard({
  item,
  asOf,
  titleOf,
  note,
  showLevel = false,
  defaultOpen = false,
}: {
  item: ComplianceItem;
  asOf: string;
  titleOf: (id: string) => string | undefined;
  /** Shown above the chips, for what is special about the item in its section. */
  note?: ReactNode;
  /** Adds the level (city, county, state, federal) as a chip, for lists that are not grouped by level. */
  showLevel?: boolean;
  /** Starts with the details open. */
  defaultOpen?: boolean;
}) {
  const { m, date, relativeDays } = useI18n();
  return (
    <Collapse
      card
      level={3}
      defaultOpen={defaultOpen}
      // the title is a link and the note can hold buttons, so only the chevron is the toggle
      toggleLabel={item.title}
      summary={
        <YStack gap="1.5" alignItems="flex-start" width="100%">
          {item.nextDue ? (
            <Text
              fontSize="sm"
              fontWeight="700"
              color={item.nextDue < asOf || isSoon(item.nextDue, asOf) ? "red-600" : undefined}
            >
              {m.dueShort(date(item.nextDue))} · {relativeDays(item.nextDue, asOf)}
            </Text>
          ) : item.deadline ? (
            <Text fontSize="sm" fontWeight="700">
              {item.deadline}
            </Text>
          ) : null}
          <Text fontWeight="600" textAlign="left" alignSelf="stretch">
            <ExternalLink url={item.url}>{item.title}</ExternalLink>
          </Text>
          <Text fontSize="sm" color="placeholder-color">
            {item.authority}
          </Text>
          {note}
          <XStack gap="1.5" flexWrap="wrap">
            <Chip>{m.frequencies[item.frequency] ?? item.frequency}</Chip>
            {showLevel && <Chip tone="info">{m.jurisdictions[item.jurisdiction]}</Chip>}
            <Fee item={item} />
            <Confidence item={item} />
          </XStack>
          <FeeNote item={item} />
        </YStack>
      }
    >
      <ObligationDetails item={item} titleOf={titleOf} />
    </Collapse>
  );
}

const lowest = (values: unknown[]): number | undefined => {
  const numbers = values.filter((value): value is number => typeof value === "number");
  return numbers.length === values.length && numbers.length > 0 ? Math.min(...numbers) : undefined;
};

/**
 * The conditions worth showing. Full-time employees are employees, so a full-time headcount that is enough is already
 * enough as a headcount: "has employees" says it, and "has full-time employees" next to it adds nothing.
 */
export function withoutImplied<T extends { field: string; values: unknown[] }>(when: T[]): T[] {
  const employees = lowest(when.find((condition) => condition.field === "employeeCount")?.values ?? []);
  if (employees === undefined) {
    return when;
  }
  return when.filter((condition) => {
    const fullTime = condition.field === "fullTimeEmployeeCount" ? lowest(condition.values) : undefined;
    return fullTime === undefined || fullTime < employees;
  });
}

/** Describes the values of one profile field that would bring an item in. */
export function describeWhen(m: Messages, { field, values }: { field: string; values: unknown[] }): string {
  if (
    values.length > 0 &&
    (field === "employeeCount" || field === "fullTimeEmployeeCount") &&
    values.every((value): value is number => typeof value === "number") &&
    Math.min(...values) > 0
  ) {
    const above = Math.min(...values) - 1;
    return above === 0 && m.hasAny[field]
      ? m.hasAny[field]
      : `${m.fields[field] ?? field}: ${m.operators[">"]} ${above}`;
  }
  const flag = m.flags[field];
  if (flag && values.length === 1 && typeof values[0] === "boolean") {
    return values[0] ? flag.yes : flag.no;
  }
  const shown = values
    .slice(0, 3)
    .map((value) => (typeof value === "boolean" ? (value ? m.yes : m.no) : String(value)));
  return `${m.fields[field] ?? field}: ${shown.join(", ")}${values.length > 3 ? " …" : ""}`;
}

/** Describes a whole condition tree in words: comparisons as "field is value", groups by name, "or" and "not" spelled out. */
export function describeCondition(m: Messages, c: Condition, nested = false): string {
  if ("group" in c) {
    return m.groups[c.group] ?? c.group;
  }
  if ("all" in c) {
    return c.all.map((part) => describeCondition(m, part, true)).join("; ");
  }
  if ("any" in c) {
    const text = c.any.map((part) => describeCondition(m, part, true)).join(` ${m.conditionWords.or} `);
    return nested ? `(${text})` : text;
  }
  if ("not" in c) {
    return `${m.conditionWords.not} ${describeCondition(m, c.not, true)}`;
  }
  const value = Array.isArray(c.value) ? c.value.join(", ") : String(c.value);
  return `${m.fields[c.field] ?? c.field} ${m.operators[c.op]} ${value}`;
}
