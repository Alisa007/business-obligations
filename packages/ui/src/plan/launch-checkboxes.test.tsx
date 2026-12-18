// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultConfig } from "@tamagui/config/v6";
import { TamaguiProvider, createTamagui } from "tamagui";
import { planLaunch } from "business-obligations";
import { LaunchList } from "../index";
import { stepLayers } from "./StepTree";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const tamaguiConfig = createTamagui(defaultConfig);
const plan = planLaunch(
  {
    entityType: "llc",
    zip: "60601",
    city: "Chicago",
    county: "Cook",
    industry: "restaurant",
    employeeCount: 3,
  },
  { startDate: "2026-11-02" },
);
const order = stepLayers(plan.steps).flat();

let root: Root | undefined;
let host: HTMLElement | undefined;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

function mount(props: Partial<React.ComponentProps<typeof LaunchList>> = {}) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <LaunchList plan={plan} costs={plan.costs} {...props} />
      </TamaguiProvider>,
    );
  });
  return host;
}
const boxes = () => [...document.querySelectorAll<HTMLElement>('[role="checkbox"][id^="step-"]')];
const box = (id: string) => document.getElementById(`step-${id}`)!;
const click = (el: Element) => {
  act(() => {
    (el as HTMLElement).click();
  });
};
const checkedIds = () => boxes().filter((b) => b.getAttribute("aria-checked") === "true");

describe("launch plan checkboxes", () => {
  it("has a box for every step, none checked to begin with", () => {
    mount();
    expect(boxes().length).toBe(plan.steps.length);
    expect(checkedIds()).toHaveLength(0);
  });

  it("checks a step when its box is pressed, and unchecks it when pressed again", () => {
    mount();
    const id = order[0].item.id;
    click(box(id));
    expect(box(id).getAttribute("aria-checked")).toBe("true");
    expect(checkedIds()).toHaveLength(1);
    click(box(id));
    expect(box(id).getAttribute("aria-checked")).toBe("false");
  });

  it("counts the steps done in the progress, and only the ones in this plan", () => {
    mount({ done: new Set([order[0].item.id, "not-in-this-plan"]), onToggle: () => undefined });
    expect(document.body.textContent).toContain(`1 / ${String(plan.steps.length)}`);
  });

  it("changes the box even when the host gives onToggle but keeps no state of its own", () => {
    const onToggle = vi.fn();
    mount({ onToggle });
    const id = order[0].item.id;
    click(box(id));
    expect(onToggle).toHaveBeenCalledWith(id, true);
    expect(box(id).getAttribute("aria-checked")).toBe("true");
  });

  it("follows `done` when the host keeps the state, and does not change by itself", () => {
    const onToggle = vi.fn();
    const id = order[0].item.id;
    mount({ done: new Set(), onToggle });
    click(box(id));
    expect(onToggle).toHaveBeenCalledWith(id, true);
    expect(box(id).getAttribute("aria-checked")).toBe("false");
  });

  it("starts from the steps the host says are done", () => {
    const id = order[0].item.id;
    mount({ done: new Set([id]), onToggle: () => undefined });
    expect(box(id).getAttribute("aria-checked")).toBe("true");
  });

  it("marks the first step that is not done as the next one, and moves the mark when it is checked", () => {
    mount();
    const marked = () =>
      boxes()
        .filter((b) => b.closest('[id^="step-card-"]')?.textContent?.startsWith("Next"))
        .map((b) => b.id);
    const [first, second] = [order[0].item.id, order[1].item.id];
    expect(marked()).toEqual([`step-${first}`]);
    click(box(first));
    expect(marked()).toEqual([`step-${second}`]);
    click(box(first));
    expect(marked()).toEqual([`step-${first}`]);
  });
});
