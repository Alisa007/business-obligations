import { describeFee, type ComplianceItem } from "business-obligations";
import { useI18n } from "../i18n/context";
import { Text } from "tamagui";
import { Chip } from "../shared/primitives";

export function Confidence({ item }: { item: ComplianceItem }) {
  const { m, date } = useI18n();
  const provenance = item.provenance;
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

export function Fee({ item, showMissing }: { item: ComplianceItem; showMissing?: boolean }) {
  const { m, money } = useI18n();
  // The type says every item has a cost, but items saved by an older engine do not.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!item.cost) {
    // Items from an older engine come without a cost: say so where the fee must always be visible, never "no fee".
    return showMissing ? (
      <Chip outline tone="warn">
        {m.feeNotConfirmed}
      </Chip>
    ) : null;
  }
  const { cost } = item;
  // Say what is known: nothing to pay, an amount, an amount that depends on something, or not researched yet.
  if (cost.amount === 0 || cost.basis === "free") {
    return <Chip>{m.noFee}</Chip>;
  }
  if (cost.basis === "unknown") {
    return (
      <Chip outline tone="warn">
        {m.feeNotConfirmed}
      </Chip>
    );
  }
  if (
    cost.amount === undefined &&
    (cost.basis === "varies" || cost.basis === "tiered" || cost.basis === "percent")
  ) {
    const detail = describeFee(feeNote(item) ? { ...cost, note: undefined } : cost);
    return <Chip>{detail === "Varies" ? m.feeVaries : m.fee(detail)}</Chip>;
  }
  return (
    <Chip>
      {m.fee(
        cost.amount !== undefined
          ? money(cost.amount)
          : describeFee(feeNote(item) ? { ...cost, note: undefined } : cost),
      )}
    </Chip>
  );
}

export function FeeNote({ item, indent }: { item: ComplianceItem; indent?: boolean }) {
  const note = feeNote(item);
  return note ? (
    <Text fontSize="sm" color="placeholder-color" paddingLeft={indent ? "8" : undefined}>
      {note}
    </Text>
  ) : null;
}
