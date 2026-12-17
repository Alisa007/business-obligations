import { expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";

const find = (state: string, county: string, city: string, activity: string, title: string) => {
  const profile: BusinessProfile = {
    state,
    county,
    city,
    entityType: "llc",
    isFormed: true,
    activities: [activity],
  };
  return evaluate(profile, { asOf: "2026-12-18" }).items.find((i) => i.title.includes(title));
};

it("schedules monthly Essex County filings for short-term rentals only", () => {
  const title = "File the Essex County occupancy tax return";
  const rental = find("NY", "Essex", "Lake Placid", "short-term-rental", title);
  expect(rental?.description).toContain("by the 20th after each month");
  expect(rental?.nextDue).toBe("2026-12-20");
  const other = find("NY", "Essex", "Lake Placid", "lodging", title);
  expect(other?.deadline).toContain("state sales-tax quarters");
  expect(other?.nextDue).toBeUndefined();
});

it("does not call Essex County registration free or one-time", () => {
  const item = find("NY", "Essex", "Lake Placid", "lodging", "Register for the Essex County occupancy tax");
  expect(item?.cost?.basis).not.toBe("free");
  expect(item?.frequency).not.toBe("once");
  expect(item?.description).toContain("lasts 2 years");
});

it("shows Knox County's 2026 food license fees", () => {
  const item = find("OH", "Knox", "Mount Vernon", "food-service", "Knox County food license");
  expect(item?.cost).toMatchObject({ min: 26, max: 1489 });
});

it("shows no Licking County fee range while the current amounts are unknown", () => {
  const item = find("OH", "Licking", "Newark", "food-service", "Licking County food license");
  expect(item?.cost?.min).toBeUndefined();
  expect(item?.cost?.max).toBeUndefined();
});

it("tells Palm Desert businesses that license penalties are waived", () => {
  const item = find("CA", "Riverside", "Palm Desert", "retail", "Palm Desert business license");
  expect(item?.description).toContain("waives all business license penalties through March 14, 2027");
});

it("says only what was checked about a Vermont general business license", () => {
  const profile: BusinessProfile = {
    state: "VT",
    county: "Chittenden",
    city: "Burlington",
    entityType: "llc",
    isFormed: true,
  };
  const text = JSON.stringify(evaluate(profile, { asOf: "2026-12-18" }).items);
  expect(text).not.toContain("Vermont has no general business license");
});
