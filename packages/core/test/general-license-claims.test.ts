import { expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";

it.each([
  ["CT", "Hartford", "Hartford"],
  ["HI", "Honolulu", "Honolulu"],
  ["IA", "Polk", "Des Moines"],
  ["IN", "Marion", "Indianapolis"],
  ["ME", "Cumberland", "Portland"],
  ["MN", "Hennepin", "Minneapolis"],
  ["NH", "Hillsborough", "Manchester"],
  ["NY", "Albany", "Albany"],
  ["TX", "Travis", "Austin"],
  ["WI", "Dane", "Madison"],
])("does not state that %s has no general business license", (state, county, city) => {
  const profile: BusinessProfile = { state, county, city, entityType: "llc", isFormed: true };
  const text = evaluate(profile, { asOf: "2026-12-18" })
    .items.map((i) => i.description)
    .join("\n");
  expect(text).not.toMatch(/no general [a-z -]*business license(?! when we checked)/);
  expect(text).toMatch(/We found no general [a-z ]+business license when we checked/);
});
