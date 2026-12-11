import { describeFee, type ComplianceItem } from "business-obligations";
import { useI18n } from "../i18n/context";
import { Text } from "tamagui";
import { Chip } from "../shared/primitives";

export function Confidence({ item }: { item: ComplianceItem }) {
  const { m, date } = useI18n();
  const provenance = item.provenance;
  if (!provenance) {
    return null;
  }
  const label =
    provenance.confidence === "checked"
      ? m.checked(provenance.checkedOn ? date(provenance.checkedOn) : undefined)
      : provenance.confidence === "unconfirmed"
        ? m.partlyUnconfirmed
        : m.notIndividuallyChecked;
  const tone =
    provenance.confidence === "checked"
      ? "good"
      : provenance.confidence === "unconfirmed"
        ? "warn"
        : "neutral";
  return (
    <>
      <Chip outline tone={tone}>
        {label}
      </Chip>
      {provenance.stale && (
        <Chip outline tone="warn">
          {m.reviewOverdue}
        </Chip>
      )}
    </>
  );
}

/** The sentence that goes with a fee that has no single amount: too long for a chip, so it is shown as text. */
const feeNote = (item: ComplianceItem) => {
  // Items from an older engine can come without a cost.
  const cost = item.cost as ComplianceItem["cost"] | undefined;
  return cost && cost.amount === undefined && cost.basis !== "tiered" ? cost.note : undefined;
};

export function Fee({ item }: { item: ComplianceItem }) {
  const { m, money } = useI18n();
  if (!item.cost) {
    return null;
  }
  const amount =
    item.cost.amount !== undefined
      ? money(item.cost.amount)
      : describeFee(feeNote(item) ? { ...item.cost, note: undefined } : item.cost);
  return <Chip>{m.fee(amount)}</Chip>;
}

export function FeeNote({ item, indent }: { item: ComplianceItem; indent?: boolean }) {
  const note = feeNote(item);
  return note ? (
    <Text fontSize="sm" color="placeholder-color" paddingLeft={indent ? "8" : undefined}>
      {note}
    </Text>
  ) : null;
}
