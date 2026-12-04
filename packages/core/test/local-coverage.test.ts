import { describe, expect, it } from "vitest";
import { evaluate, localCoverage } from "../src";
import { findCity } from "../src/data";

const base = { entityType: "llc", state: "CA", city: "Chico", county: "Butte" } as const;
const chico = (extra: object) =>
  evaluate({ ...base, ...extra }).items.filter((i) => i.ruleId === "local.seeded-city");

describe("verification level", () => {
  it("returns an unread page as a prompt, not a checked obligation", () => {
    const building = chico({ naics: "236118" }).find((i) => i.obligationType === "building_permit")!;
    expect(building.kind).toBe("prompt");
    expect(building.verificationLevel).toBe("page_only");
    expect(building.provenance.confidence).toBe("unconfirmed");
  });
});

describe("activity triggers", () => {
  it("shows a building permit to a non-construction business that is remodeling", () => {
    const types = (extra: object) => chico(extra).map((i) => i.obligationType);
    expect(types({ naics: "722511" })).not.toContain("building_permit");
    expect(types({ naics: "722511", activities: ["remodeling"] })).toContain("building_permit");
    expect(types({ activities: ["right_of_way_work"] })).toContain("encroachment_permit");
  });
});

describe("localCoverage", () => {
  it("separates not required from not researched", () => {
    const dana = findCity("CA", "Dana Point", "Orange")!;
    expect(localCoverage(dana, ["business_license", "building_permit"])).toMatchObject({
      business_license: "not_required",
    });
    expect(localCoverage({ items: [] }, ["zoning"])).toEqual({ zoning: "not_researched" });
  });
});
