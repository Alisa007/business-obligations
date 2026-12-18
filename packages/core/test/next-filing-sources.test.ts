import { expect, it } from "vitest";
import { evaluate, type BusinessProfile } from "../src";

const base = { entityType: "llc", isFormed: true } as const;

it("routes Bay County tourist tax to the current Collector and registration help", () => {
  const p: BusinessProfile = {
    ...base,
    state: "FL",
    county: "Bay",
    city: "Panama City Beach",
    activities: ["lodging"],
  };
  const items = evaluate(p, { asOf: "2026-12-17" }).items;
  const registration = items.find((i) => i.title.includes("Register for the Bay County tourist"));
  const filing = items.find((i) => i.title.includes("File the Bay County tourist"));
  expect(registration?.url).toContain("https://baycountyfltax.gov/tdt/register/");
  expect(filing?.url).toContain("https://baycountyfltax.gov/tdt/");
});

it("uses the agriculture department's food safety page and keeps the county ordinance", () => {
  const p: BusinessProfile = {
    ...base,
    state: "IL",
    county: "Franklin",
    city: "Benton",
    activities: ["food-service"],
  };
  const items = evaluate(p, { asOf: "2026-12-17" }).items;
  const permit = items.find((i) => i.title.includes("Franklin County food permit"));
  expect(permit?.url).toContain("https://agr.illinois.gov/safety.html");
  expect(permit?.url?.some((url) => url.includes("codelibrary"))).toBe(true);
});

it("links both Delaware County occupancy forms from the current Treasurer page", () => {
  const p: BusinessProfile = {
    ...base,
    state: "NY",
    county: "Delaware",
    city: "Delhi",
    activities: ["lodging"],
  };
  const local = evaluate(p, { asOf: "2026-12-17" }).items.filter((i) =>
    i.title.includes("Delaware County occupancy tax"),
  );
  expect(local).toHaveLength(2);
  for (const item of local) {
    expect(item.url).toContain("https://www.delcony.gov/trs/home/services/");
  }
});
