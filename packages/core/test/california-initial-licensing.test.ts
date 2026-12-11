import { describe, expect, it } from "vitest";
import { planLaunch } from "../src";

const plan = (city: string, county: string) =>
  planLaunch({ state: "CA", city, county, entityType: "llc" }, { startDate: "2026-12-11" });
const step = (city: string, county: string, title: string) =>
  plan(city, county).steps.find((s) => s.item.title === title);

describe("California initial filings and licenses", () => {
  it("dates the first Statement of Information 90 days from formation, with its fee", () => {
    const item = step("Visalia", "Tulare", "File the initial California Statement of Information")?.item;
    expect(item).toMatchObject({ nextDue: "2027-03-18", cost: { amount: 20 } });
  });

  it("repeats the LLC fee every year, due in the sixth month", () => {
    const item = step("Visalia", "Tulare", "Check whether the California LLC fee applies (Form 3536)")?.item;
    expect(item).toMatchObject({ kind: "prompt", frequency: "annual", nextDue: "2027-06-15" });
  });

  it.each([
    [
      "Visalia",
      "Tulare",
      "Apply for a Visalia business tax certificate",
      "Renew a Visalia business tax certificate",
    ],
    [
      "Berkeley",
      "Alameda",
      "Apply for a new Berkeley business license",
      "Renew Berkeley business license tax",
    ],
    [
      "Alameda",
      "Alameda",
      "Obtain a City of Alameda business license",
      "Renew the City of Alameda business license",
    ],
    [
      "Palo Alto",
      "Santa Clara",
      "Register for a Palo Alto Business Registry Certificate",
      "Renew the Palo Alto Business Registry Certificate",
    ],
  ])("separates the first %s application from its renewal", (city, county, first, renewal) => {
    expect(step(city, county, first)).toMatchObject({ phase: "license", item: { frequency: "once" } });
    expect(step(city, county, renewal)?.phase).toBe("operate");
  });

  it("includes zoning clearance for a business in Alameda", () => {
    expect(
      step("Alameda", "Alameda", "Obtain Alameda zoning clearance for your business location"),
    ).toBeDefined();
  });
});
