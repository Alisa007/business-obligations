import { findCity, findCounty, STATES } from "business-obligations";
import { Paragraph, Text, XStack, YStack } from "tamagui";
import { WithLocale, useI18n } from "../i18n/context";
import type { Messages } from "../i18n/messages";
import { ExternalLink } from "../shared/primitives";
import { host } from "../shared/url";

export interface LocationSummaryProps {
  /** Two-letter state code. The state is always needed: cities and counties are looked up within it. */
  state: string;
  /** County name as the ZIP data spells it, without "County". */
  county?: string;
  /** City name. */
  city?: string;
  /** Use a compact summary when detailed local requirements are shown elsewhere. */
  compact?: boolean;
  /**
   * Translates text from the data (the titles of local items), which is in English: usually
   * `(text) => localizeText(text, es)`, with `es` from `business-obligations/locales/es`.
   */
  translate?: (text: string) => string;
  /** With `compact`: no frame of its own, for use inside another card. */
  bare?: boolean;
  /** See `LaunchListProps.locale`. */
  locale?: string;
  /** See `LaunchListProps.messages`. */
  messages?: Messages;
}

const asList = (value?: string | string[]) => (value ? [value].flat() : []);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <YStack gap="1" flexBasis={260} flexGrow={1} flexShrink={1}>
      <Text fontSize="sm" color="placeholder-color">
        {label}
      </Text>
      <Text>{children}</Text>
    </YStack>
  );
}

/**
 * What is specific to the smallest place given: the city when there is one, otherwise the county, otherwise the
 * state. Everything comes from the engine's data for that one place; the state and federal rules the plan shares
 * are not repeated. Text from the data is in English: pass `translate` for item titles; agency names stay as written.
 */
export function LocationSummary(props: LocationSummaryProps) {
  return (
    <WithLocale locale={props.locale} messages={props.messages}>
      <LocationSummaryBody {...props} />
    </WithLocale>
  );
}

function LocationSummaryBody({
  state,
  county,
  city,
  compact = false,
  bare = false,
  translate = (text) => text,
}: LocationSummaryProps) {
  const { m, date } = useI18n();
  const stateData = (STATES as Partial<typeof STATES>)[state];
  const local = city ? findCity(state, city, county) : county ? findCounty(state, county) : undefined;
  const name = city ?? county ?? stateData?.name ?? state;
  const status = local?.status;
  const sources = [...new Set(asList(local?.sourceUrl))];
  const agencies = stateData
    ? ([
        ["filing", stateData.filing],
        ["revenue", stateData.revenue],
        ["labor", stateData.labor],
      ] as const)
    : [];

  if (compact && bare) {
    // The name and one line of what is local, for a card that has the other figures around it.
    const items = local?.items.slice(0, 3) ?? [];
    const more = (local?.items.length ?? 0) - items.length;
    return (
      <YStack gap="1" width="100%">
        <XStack columnGap="3" alignItems="baseline" flexWrap="wrap">
          <Text fontSize="lg" fontWeight="700" role="heading" aria-level={2}>
            {name}
          </Text>
          {status ? (
            <Text fontSize="sm" color="placeholder-color">
              {m.summary.status[status]}
              {local.checkedOn ? ` · ${m.summary.checkedOn(date(local.checkedOn))}` : ""}
            </Text>
          ) : null}
        </XStack>
        {items.length ? (
          <YStack gap="1">
            <Text fontSize="sm" fontWeight="600">
              {m.summary.localRules}
            </Text>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {items.map((item) => (
                <li key={item.id}>
                  <Text fontSize="sm">
                    <ExternalLink url={item.url}>{translate(item.title)}</ExternalLink>
                  </Text>
                </li>
              ))}
            </ul>
            {more > 0 ? (
              <Text fontSize="sm" color="placeholder-color">
                {m.summary.moreRules(more)}
              </Text>
            ) : null}
          </YStack>
        ) : null}
      </YStack>
    );
  }

  return (
    <YStack
      gap={compact ? "1.5" : "3"}
      render="section"
      width="100%"
      padding={compact ? "3" : "4"}
      borderWidth={1}
      borderColor="border-color"
      borderRadius="lg"
    >
      <Text fontSize={compact ? "lg" : "xl"} fontWeight="700" role="heading" aria-level={2}>
        {compact ? name : m.summary.heading(name)}
      </Text>
      {!compact && !city && !county && stateData?.salesTax.permit ? (
        <XStack gap="4" flexWrap="wrap">
          <Row label={m.summary.salesTaxPermit}>{stateData.salesTax.permit}</Row>
        </XStack>
      ) : null}
      {status ? (
        <YStack gap="1">
          <Text>
            {m.summary.status[status]}
            {local.checkedOn ? ` · ${m.summary.checkedOn(date(local.checkedOn))}` : ""}
          </Text>
          {!compact && local.items.length ? (
            <YStack gap="1">
              <Text fontWeight="600">{m.summary.localItems}</Text>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {local.items.map((item) => (
                  <li key={item.id}>
                    <ExternalLink url={item.url}>{translate(item.title)}</ExternalLink>{" "}
                    <Text color="placeholder-color">· {item.authority}</Text>
                  </li>
                ))}
              </ul>
            </YStack>
          ) : status === "rules" ? null : (
            <Paragraph fontSize="sm" color="placeholder-color">
              {m.summary.noLocalItems}
            </Paragraph>
          )}
        </YStack>
      ) : null}
      {!compact && !city && !county && agencies.length ? (
        <YStack gap="1">
          <Text fontWeight="600">{m.summary.agencies}</Text>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {agencies.map(([role, agency]) => (
              <li key={role}>
                {m.summary.agencyRoles[role]}: <ExternalLink url={agency.url}>{agency.name}</ExternalLink>
              </li>
            ))}
          </ul>
        </YStack>
      ) : null}
      {sources.length ? (
        <Paragraph fontSize="sm" color="placeholder-color">
          {m.summary.sources}:{" "}
          {sources.map((url, index) => (
            <span key={url}>
              {index ? ", " : ""}
              <ExternalLink url={url}>{host(url)}</ExternalLink>
            </span>
          ))}
        </Paragraph>
      ) : null}
    </YStack>
  );
}
