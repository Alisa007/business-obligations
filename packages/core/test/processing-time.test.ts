import { describe, expect, it } from "vitest";
import { evaluate, planLaunch, type BusinessProfile } from "../src";

const base: BusinessProfile = {
  entityType: "llc",
  state: "CA",
  employeeCount: 0,
  city: "Fresno",
  county: "Fresno",
  industry: "restaurant",
  naics: "722511",
};
const start = { startDate: "2027-01-04" };
const ready = (p: BusinessProfile) => planLaunch(p, start).readyDate;

describe("published processing times in the launch plan", () => {
  it("moves a California bar's opening date past the ABC license wait", () => {
    const bar = { ...base, activities: ["serve-alcohol"] };
    expect(ready(bar)).toBe("2027-04-28");
    const alcohol = planLaunch(bar, start).steps.find((s) => s.item.processingDays === 90);
    expect(alcohol?.target).toBe("2027-04-28");
  });

  it("leaves a restaurant that serves no alcohol on the planning allowance", () => {
    expect(ready(base)).toBe("2027-02-27");
  });

  it("keeps a caller's own license allowance", () => {
    const bar = { ...base, activities: ["serve-alcohol"] };
    expect(planLaunch(bar, { ...start, allowanceDays: { license: 45 } }).readyDate).toBe("2027-03-14");
  });

  it("states how long a California formation filing is taking", () => {
    const item = evaluate({ ...base, isFormed: false }).items.find((i) => i.ruleId === "state.formation");
    expect(item?.processingTime).toContain("two weeks by mail");
  });

  it("gives a California brewery the TTB permit wait", () => {
    const brewery = { ...base, naics: "312120" };
    const permit = evaluate(brewery).items.find((i) => i.processingDays === 75);
    expect(permit?.processingTime).toContain("TTB");
    expect(evaluate(base).items.some((i) => i.processingDays === 75)).toBe(false);
  });
});

describe("Antioch's published business license approval time", () => {
  it("allows 28 days for a new Antioch license", () => {
    const profile: BusinessProfile = {
      state: "CA",
      county: "Contra Costa",
      city: "Antioch",
      entityType: "llc",
    };
    const item = evaluate(profile).items.find(
      (i) => i.title === "Apply for an initial Antioch business license",
    );
    expect(item?.processingDays).toBe(28);
    expect(item?.cost?.note).toContain("$34 application fee");
  });
});
