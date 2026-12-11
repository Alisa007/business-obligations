import type { ComplianceItem } from "business-obligations";
import { Anchor, Text, XStack, YStack } from "tamagui";
import { useI18n } from "../i18n/context";
import { Chip, ExternalLink } from "../shared/primitives";
import { ConditionChip } from "./ConditionChip";
import { Confidence, Fee } from "./chips";
import { isSoon } from "./items";
import type { ConditionalItem } from "./ObligationsList";

/** A link to the page that has one level's requirements in full. */
export interface LevelLink {
  href: string;
  label: string;
}

function Row({
  item,
  when,
  asOf,
  onEditField,
}: {
  item: ComplianceItem;
  when?: ConditionalItem["when"];
  asOf: string;
  onEditField?: (field: string) => void;
}) {
  const { m, date } = useI18n();
  const provenance = item.provenance as ComplianceItem["provenance"] | undefined;
  // "checked" needs no mention in a short row; a warning about the data always does.
  const settled = provenance?.confidence === "checked" && !provenance.stale;
  return (
    <XStack
      flexWrap="wrap"
      gap="3"
      padding="3"
      alignItems="center"
      borderBottomWidth={1}
      borderColor="border-color"
    >
      <YStack flexBasis={240} flexGrow={1} flexShrink={1} gap="1.5" alignItems="flex-start">
        <Text fontWeight="600">
          <ExternalLink url={item.url}>{item.title}</ExternalLink>
        </Text>
        {when || !settled ? (
          <XStack gap="1.5" flexWrap="wrap">
            {when && <ConditionChip when={when} onEditField={onEditField} />}
            {!settled && <Confidence item={item} />}
          </XStack>
        ) : null}
      </YStack>
      <XStack gap="1.5" flexWrap="wrap" alignItems="center">
        {item.nextDue ? (
          <Chip tone={isSoon(item.nextDue, asOf) ? "warn" : "info"} outline>
            {m.dueShort(date(item.nextDue))}
          </Chip>
        ) : (
          <Chip>{m.frequencies[item.frequency]}</Chip>
        )}
        <Fee item={item} />
      </XStack>
    </XStack>
  );
}

/** One level's items as rows of a single box: every item, in short. */
export function CompactGroup({
  items,
  maybe,
  asOf,
  link,
  onEditField,
}: {
  items: ComplianceItem[];
  maybe: ConditionalItem[];
  asOf: string;
  link?: LevelLink;
  onEditField?: (field: string) => void;
}) {
  return (
    <YStack borderWidth={1} borderColor="border-color" borderRadius="lg" overflow="hidden">
      {items.map((item) => (
        <Row key={item.id} item={item} asOf={asOf} />
      ))}
      {maybe.map(({ item, when }) => (
        <Row key={item.id} item={item} when={when} asOf={asOf} onEditField={onEditField} />
      ))}
      {link ? (
        <XStack padding="3">
          <Anchor href={link.href} color="accent-background" fontWeight="600">
            {link.label} →
          </Anchor>
        </XStack>
      ) : null}
    </YStack>
  );
}
