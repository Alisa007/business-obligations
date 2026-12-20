import { expect, it } from "vitest";
import { describeFee, estimateCosts, evaluate } from "../src";
import type { ComplianceItem } from "../src";

const item = (id: string, cost: object, frequency = "once") =>
  ({
    id,
    title: id,
    frequency,
    state: "CA",
    cost: { currency: "USD", ...cost },
  }) as unknown as ComplianceItem;

it("counts the fixed part of a fee that varies and still reports the rest as unknown", () => {
  const est = estimateCosts([item("license", { basis: "varies", amount: 29 })]);
  expect(est.oneTime).toBe(29);
  expect(est.lines.map((l) => l.id)).toEqual(["license"]);
  expect(est.unknown.map((u) => u.id)).toEqual(["license"]);
});

it("counts the fixed part of a yearly fee that varies once a year", () => {
  expect(estimateCosts([item("renewal", { basis: "varies", amount: 10 }, "annual")]).annual).toBe(10);
});

it("leaves a fee that varies with no fixed part out of the totals", () => {
  const est = estimateCosts([item("tax", { basis: "varies" })]);
  expect(est.oneTime + est.annual).toBe(0);
  expect(est.lines).toEqual([]);
  expect(est.unknown).toHaveLength(1);
});

it("says that a fee has a fixed part and a part that varies", () => {
  expect(describeFee({ basis: "varies", amount: 29 })).toBe("$29 fixed, plus an amount that varies");
});

it("counts Berkeley's $25 registration fee and $4 state fee in the new-license fee", () => {
  const { items } = evaluate(
    { entityType: "llc", state: "CA", county: "Alameda", city: "Berkeley" } as never,
    { asOf: "2026-12-16" },
  );
  const license = items.find((i) => i.title === "Apply for a new Berkeley business license");
  expect(license?.cost).toMatchObject({ basis: "varies", amount: 29 });
  const est = estimateCosts([license!]);
  expect(est.oneTime).toBe(29);
});
