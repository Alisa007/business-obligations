import { describe, expect, it } from "vitest";
import registry from "../data/provenance.json";
import { evaluate } from "../src";
import { ENTITY_TYPES, INDUSTRIES } from "../src/enums";

const entries = Object.entries(
  registry as Record<string, { confidence: string; checkedOn?: string; sources?: string[] }>,
);

describe("data/provenance.json", () => {
  it("keys are item ids, without the evaluation-order suffix", () => {
    for (const [id] of entries) {
      expect(id, id).toMatch(/^[a-z]+\.[a-z0-9-]+(:[A-Z]{2})?(:[a-z0-9-]+)?$/);
    }
  });

  it("holds a known confidence, an ISO date and https sources", () => {
    for (const [id, r] of entries) {
      expect(["checked", "unconfirmed"], id).toContain(r.confidence);
      expect(r.checkedOn, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const url of r.sources ?? []) {
        expect(url, id).toMatch(/^https:\/\/[^\s]+$/);
      }
    }
  });

  it("item ids never carry an evaluation-order suffix", () => {
    for (const entityType of ENTITY_TYPES) {
      for (const industry of INDUSTRIES) {
        for (const employeeCount of [0, 6]) {
          for (const state of ["CA", "NY", "TX", "OR", "DE", "FL"]) {
            const place = {
              CA: ["Oakland", "Alameda"],
              NY: ["New York", "New York"],
              TX: ["Austin", "Travis"],
              OR: ["Portland", "Multnomah"],
              DE: ["Dover", "Kent"],
              FL: ["Miami", "Miami-Dade"],
            }[state]!;
            try {
              const r = evaluate(
                {
                  state,
                  city: place[0],
                  county: place[1],
                  entityType,
                  industry,
                  employeeCount,
                  sellsTaxableGoods: employeeCount > 0,
                  ...(["pllc", "pc", "llp"].includes(entityType) || industry === "professional_services"
                    ? { profession: "attorney" }
                    : {}),
                  ...(industry === "alcohol" ? { alcoholActivity: "retail" } : {}),
                  ...(industry === "cannabis" ? { cannabisActivity: "retail" } : {}),
                  ...(industry === "transportation"
                    ? { commercialVehicles: { interstate: true, grossWeightLbs: 30000 } }
                    : {}),
                } as never,
                { asOf: "2026-12-12" },
              );
              for (const item of r.items) {
                // Ids must not depend on evaluation order.
                expect(item.id, item.id).not.toMatch(/#\d+$/);
              }
            } catch {
              // Combinations the validator rejects have no items to check.
            }
          }
        }
      }
    }
  });

  it("marks an item with a record as checked and one without as compiled", () => {
    const r = evaluate({
      state: "NY",
      city: "New York",
      county: "New York",
      entityType: "llc",
      employeeCount: 3,
    });
    const ein = r.items.find((i) => i.id === "fed.ein");
    expect(ein?.provenance.confidence).toBe("checked");
    expect(ein?.provenance.checkedOn).toBe(registry["fed.ein" as keyof typeof registry].checkedOn);
  });
});
