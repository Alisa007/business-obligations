"use client";

import { Paragraph, Text, XStack, YStack } from "tamagui";
import {
  Chip,
  Collapse,
  ExternalLink,
  ObligationsSummary,
  PlanSummary,
  formatDate,
  formatMoney,
  getMessages,
} from "business-obligations-ui";
import { summarize, type Analysis } from "../lib/plan";
import { Muted } from "./ui";

// ---- What-if ----

const MONEY_FIELDS = new Set([
  "annualPayroll",
  "annualRevenue",
  "annualNetIncome",
  "largestContractorPaymentUsd",
  "projectValueUsd",
]);
const FIELD_NAMES = getMessages("en").fields;

/** "employeeCount" as "Number of employees": the package's own name for the input, or the key spaced out. */
const fieldName = (field: string) => {
  const name = FIELD_NAMES[field] ?? field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return name.charAt(0).toUpperCase() + name.slice(1);
};

/** A value as a person would say it: yes or no, a dollar amount, a number with its separators. */
const showValue = (field: string, value: unknown): string => {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "number") {
    return MONEY_FIELDS.has(field) ? formatMoney(value) : value.toLocaleString("en-US");
  }
  return typeof value === "string" ? value : JSON.stringify(value);
};

function Delta({ added, removed }: { added: number; removed: number }) {
  return (
    <XStack gap="1.5" alignItems="center" flexWrap="wrap">
      {added > 0 && (
        <Chip tone="good" outline>
          +{added} added
        </Chip>
      )}
      {removed > 0 && (
        <Chip tone="bad" outline>
          −{removed} removed
        </Chip>
      )}
    </XStack>
  );
}

export function WhatIfView({ data }: { data: Analysis }) {
  const { sensitivity } = data.analysis;
  return (
    <YStack gap="3">
      <Muted>
        Details you left blank are filled in with a typical value. Here is what would change in your list if
        they were different.
      </Muted>
      {sensitivity.length === 0 ? (
        <Muted>Nothing changes with these inputs.</Muted>
      ) : (
        <YStack gap="3">
          {sensitivity.map((s) => (
            <YStack
              key={s.field}
              render="section"
              aria-label={fieldName(s.field)}
              borderWidth={1}
              borderColor="border-color"
              borderRadius="lg"
              overflow="hidden"
            >
              <XStack
                gap="2"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                paddingHorizontal="3"
                paddingVertical="2.5"
                backgroundColor="color-2"
              >
                <Text fontWeight="700">{fieldName(s.field)}</Text>
                <Text fontSize="sm" color="placeholder-color">
                  Now:{" "}
                  <Text fontWeight="600" color="color">
                    {showValue(s.field, s.current)}
                  </Text>
                </Text>
              </XStack>
              <YStack>
                {s.changes.slice(0, 4).map((c, index) => (
                  <XStack
                    key={JSON.stringify(c.value)}
                    gap="2"
                    columnGap="4"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    paddingHorizontal="3"
                    paddingVertical="2.5"
                    borderTopWidth={index === 0 ? 0 : 1}
                    borderColor="border-color"
                  >
                    <Text>
                      <Text color="placeholder-color">If </Text>
                      <Text fontWeight="600">{showValue(s.field, c.value)}</Text>
                    </Text>
                    <Delta added={c.added.length} removed={c.removed.length} />
                  </XStack>
                ))}
              </YStack>
            </YStack>
          ))}
        </YStack>
      )}
    </YStack>
  );
}

// ---- Summary above the tabs ----

export function ResultSummary({
  data,
  tab,
  done,
}: {
  data: Analysis;
  tab: string;
  done?: ReadonlySet<string>;
}) {
  const { result } = data;
  const s = summarize(result, data.ongoing);
  const city = result.profile.city;
  const place = data.federalOnly
    ? "Federal requirements"
    : [city, result.profile.state].filter(Boolean).join(", ");
  // The launch plan has its own card (dates, fees, progress); every other tab starts from the obligations.
  if (tab === "plan") {
    return <PlanSummary plan={data.plan} place={place} costs={data.costs} done={done} />;
  }
  return (
    <YStack gap="3">
      <ObligationsSummary
        items={data.ongoing}
        state={data.federalOnly ? undefined : result.profile.state}
        county={result.profile.county}
        city={result.profile.city}
        next={s.next ? { title: s.next.title, date: s.next.nextDue } : undefined}
        asOf={result.asOf}
        dueSoon={s.dueSoon}
        checked={s.verified}
        costs={data.ongoingCosts}
      />
      {s.verified < s.total && (
        <Muted>
          {s.total - s.verified === 1
            ? "1 obligation was"
            : `${String(s.total - s.verified)} obligations were`}{" "}
          compiled from public sources and not individually checked
          {s.stale > 0 ? `; ${String(s.stale)} are past their review date` : ""}. Each item shows its sources
          and a link to report errors.
        </Muted>
      )}
      {data.federalOnly && (
        <Muted>
          Only federal requirements are shown. Enter a ZIP code to add the state, county and city ones.
        </Muted>
      )}
      {!data.federalOnly && !s.hasCityData && (
        <Muted>
          No city-specific requirements are on file for {city}. Local licenses and permits may still apply;
          check with the city.
        </Muted>
      )}
      {s.changes.length > 0 && (
        <Collapse
          level={3}
          summary={
            <Text fontWeight="600">
              {s.changes.length} rule {s.changes.length === 1 ? "change" : "changes"} coming that affect this
              business
            </Text>
          }
        >
          <YStack gap="1" paddingBottom="2">
            {s.changes.map((c) => (
              <Paragraph key={c.id}>
                <Text fontWeight="600">{formatDate(c.effective)}</Text> · {c.summary}{" "}
                {c.source ? <ExternalLink url={c.source}>source</ExternalLink> : null}
              </Paragraph>
            ))}
          </YStack>
        </Collapse>
      )}
    </YStack>
  );
}
