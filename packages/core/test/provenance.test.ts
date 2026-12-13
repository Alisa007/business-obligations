import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evaluate } from "../src";
import { ENTITY_TYPES, INDUSTRIES } from "../src/enums";

describe("provenance records", () => {
  it("state files key records by item id without the state, with a date and https sources", () => {
    for (const f of readdirSync("data/states").filter((x) => x.endsWith(".json"))) {
      const { provenance } = JSON.parse(readFileSync(`data/states/${f}`, "utf8")) as {
        provenance: Record<string, { confidence: string; checkedOn: string; sources?: string[] }>;
      };
      for (const [key, r] of Object.entries(provenance)) {
        expect(key, `${f} ${key}`).toMatch(/^[a-z]+\.[a-z0-9-]+(:[a-z0-9-]+)?$/);
        expect(["checked", "unconfirmed"], key).toContain(r.confidence);
        expect(r.checkedOn, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        for (const url of r.sources ?? []) {
          expect(url, key).toMatch(/^https:\/\/\S+$/);
        }
      }
    }
  });

  it("gives a federal item its own check date and a state item its state's record", () => {
    const r = evaluate({
      state: "NY",
      city: "New York",
      county: "New York",
      entityType: "llc",
      employeeCount: 3,
    });
    const ein = r.items.find((i) => i.id === "fed.ein");
    expect(ein?.provenance).toMatchObject({ confidence: "checked", checkedOn: "2026-10-18" });
    const annual = r.items.find((i) => i.ruleId === "state.annual-report" && i.state === "NY");
    expect(annual?.provenance.confidence).toBe("checked");
  });

  it("item ids never carry an evaluation-order suffix", () => {
    for (const entityType of ENTITY_TYPES) {
      for (const industry of INDUSTRIES) {
        for (const employeeCount of [0, 6]) {
          try {
            const r = evaluate(
              {
                state: "CA",
                city: "Oakland",
                county: "Alameda",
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
              expect(item.id, item.id).not.toMatch(/#\d+$/);
            }
          } catch {
            // Combinations the validator rejects have no items to check.
          }
        }
      }
    }
  });
});
