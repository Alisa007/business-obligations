import { useEffect, useState } from "react";
import { Text, XStack } from "tamagui";
import { useI18n } from "../i18n/context";
import { Chip } from "../shared/primitives";
import { focusProfileField, hasProfileField } from "../profile/focus";
import { describeWhen, withoutImplied } from "./ObligationCard";

/**
 * "Applies if" and then one chip per condition, e.g. "has employees" or "number of employees: more than 499": each takes the visitor to the input that answers it
 * (`onEditField` replaces that for a host with its own form). A condition no input answers is plain text.
 */
export function ConditionChip({
  when,
  onEditField,
}: {
  when: { field: string; values: unknown[] }[];
  onEditField?: (field: string) => void;
}) {
  const { m } = useI18n();
  // The sentence has the conditions in it wherever the language puts them, so split it at a marker.
  const [before = "", after = ""] = m.appliesIf("\u0001").split("\u0001");
  const go = (field: string) => (onEditField ? onEditField(field) : focusProfileField(field));
  // Only a condition that has an input on this page is a link: that is known once the page is there to ask.
  const [linked, setLinked] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    setLinked(new Set(when.map((condition) => condition.field).filter(hasProfileField)));
  }, [when]);
  // Quiet by design: a short label, then each condition as its own small chip, so a long list wraps by condition
  // instead of becoming one wide box.
  return (
    <XStack gap="1.5" flexWrap="wrap" alignItems="center">
      {before.trim() !== "" && (
        <Text fontSize="xs" color="placeholder-color">
          {before.trim()}
        </Text>
      )}
      {withoutImplied(when).map((condition) => (
        <Chip key={condition.field}>
          {onEditField || linked.has(condition.field) ? (
            <button
              type="button"
              onClick={() => {
                go(condition.field);
              }}
              style={{
                all: "unset",
                cursor: "pointer",
                textDecoration: "underline",
                textUnderlineOffset: 2,
              }}
            >
              {describeWhen(m, condition)}
            </button>
          ) : (
            describeWhen(m, condition)
          )}
        </Chip>
      ))}
      {after.trim() !== "" && (
        <Text fontSize="xs" color="placeholder-color">
          {after.trim()}
        </Text>
      )}
    </XStack>
  );
}
