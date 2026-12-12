import type { LaunchStep } from "business-obligations";
import type { ReactNode } from "react";
import { XStack, YStack } from "tamagui";
import { Disclosure } from "../shared/Disclosure";
import { useI18n } from "../i18n/context";

/**
 * Groups the steps into layers by what they wait for: a step sits one layer below the deepest step it depends on.
 * Steps that wait for the same things end up in the same layer, in the order the plan gives them (phase by phase), so
 * the first one is the one to do first, not the one with the nearest legal deadline.
 */
export function stepLayers(steps: LaunchStep[]): LaunchStep[][] {
  const byId = new Map(steps.map((step) => [step.item.id, step]));
  const depth = new Map<string, number>();
  const depthOf = (step: LaunchStep, trail: ReadonlySet<string> = new Set()): number => {
    const known = depth.get(step.item.id);
    if (known !== undefined) {
      return known;
    }
    // a loop in the data would never end, so a step already on the way here counts as the start
    const below = step.dependsOn
      .filter((id) => id !== step.item.id && !trail.has(id))
      .map((id) => byId.get(id))
      .filter((other): other is LaunchStep => other !== undefined)
      .map((other) => depthOf(other, new Set([...trail, step.item.id])));
    const level = below.length ? Math.max(...below) + 1 : 0;
    depth.set(step.item.id, level);
    return level;
  };
  const layers: LaunchStep[][] = [];
  for (const step of steps) {
    (layers[depthOf(step)] ??= []).push(step);
  }
  return layers.filter((layer) => layer.length > 0);
}

const LINE = "border-color";
/** How far each layer is set in from the one above it, and where the line runs inside that step. */
const INDENT = 32;
const RAIL = 12;
/** The space above a step, and how far down its card the elbow meets it. */
const SPACE = 16;
const TICK = 26;
/** Layers deeper than this stay at the same indent, so the cards keep their width. */
const MAX_DEPTH = 4;

/**
 * A step hanging from the one above: a vertical line runs down from the parent along the left, and an elbow leads off
 * it to this step's card. The line stops at the last step of its layer.
 */
function Hang({
  children,
  first,
  last,
  root,
}: {
  children: ReactNode;
  first: boolean;
  last: boolean;
  root: boolean;
}) {
  if (root) {
    // no line in the first layer, but the rows keep the same space between them as in the layers below
    return <YStack paddingTop={first ? 0 : SPACE}>{children}</YStack>;
  }
  const left = RAIL - INDENT;
  return (
    <YStack position="relative" paddingTop={SPACE}>
      <YStack
        aria-hidden
        position="absolute"
        top={0}
        left={left}
        width={1}
        backgroundColor={LINE}
        {...(last ? { height: SPACE + TICK } : { bottom: 0 })}
      />
      <XStack
        aria-hidden
        position="absolute"
        top={SPACE + TICK}
        left={left}
        width={INDENT - RAIL}
        height={1}
        backgroundColor={LINE}
      />
      {children}
    </YStack>
  );
}

/**
 * The launch plan as a tree of what waits for what, one card per step. Each layer hangs from the one above it, set in
 * a little further, with a line down the left and an elbow to every card, like a folder tree. Steps done fold away in
 * layers with several, so the ones still to do stay in view.
 */
export function StepTree({
  steps,
  done,
  renderStep,
  end,
}: {
  steps: LaunchStep[];
  done: ReadonlySet<string>;
  /** Draws a step's card; `showAfter` is set when the line above does not say what the step waits for. */
  renderStep: (step: LaunchStep, showAfter: boolean) => ReactNode;
  /** The goal the tree leads to. */
  end?: ReactNode;
}) {
  const { m } = useI18n();
  const layers = stepLayers(steps);
  return (
    <YStack role="group" aria-label={m.planMap} width="100%">
      {layers.map((layer, index) => {
        const above = layers[index - 1] ?? [];
        // The line says what a step waits for only if that is everything in the layer above.
        const implied = (step: LaunchStep) =>
          above.length > 0 &&
          step.dependsOn.length === above.length &&
          above.every((other) => step.dependsOn.includes(other.item.id));
        const show = (step: LaunchStep) => renderStep(step, index > 0 && !implied(step));
        const pending = layer.filter((step) => !done.has(step.item.id));
        const finished = layer.filter((step) => done.has(step.item.id));
        // A single step stays visible even when it is done: it is a link in the chain, not one of many.
        const rows: ReactNode[] =
          layer.length === 1
            ? layer.map((step) => <YStack key={step.item.id}>{show(step)}</YStack>)
            : pending.map((step) => <YStack key={step.item.id}>{show(step)}</YStack>);
        if (layer.length > 1 && finished.length > 0) {
          rows.push(
            <Disclosure key="done" label={m.doneSteps(finished.length)}>
              <YStack gap="3" paddingTop="2">
                {finished.map((step) => (
                  <YStack key={step.item.id}>{show(step)}</YStack>
                ))}
              </YStack>
            </Disclosure>,
          );
        }
        return (
          <YStack
            key={layer.map((step) => step.item.id).join()}
            paddingLeft={Math.min(index, MAX_DEPTH) * INDENT}
          >
            {rows.map((row, position) => (
              <Hang
                key={position}
                root={index === 0}
                first={position === 0}
                last={position === rows.length - 1}
              >
                {row}
              </Hang>
            ))}
          </YStack>
        );
      })}
      {end && <YStack paddingTop={SPACE}>{end}</YStack>}
    </YStack>
  );
}
