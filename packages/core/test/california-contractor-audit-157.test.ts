import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, nextDueDate, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-13";
const contractor: BusinessProfile = {
  state: "CA",
  city: "Sacramento",
  county: "Sacramento",
  entityType: "llc",
  industry: "construction",
  naics: "238220",
};
const of = (p: BusinessProfile, title: string) => evaluate(p, { asOf }).items.find((i) => i.title === title);
const cases = [
  ["Check the four-year CSLB inactive license renewal", "cslb-inactive-license", "four-year term"],
  [
    "Check the separate CSLB qualifying individual bond",
    "cslb-responsible-managing-employee",
    "separate $25,000",
  ],
  ["Notify CSLB and replace a departing qualifier", "cslb-qualifier-disassociation", "within 90 days"],
  [
    "Report a contractor business name or address change to CSLB",
    "cslb-business-address-change",
    "within 90 days",
  ],
  ["Register as a California home improvement salesperson", "home-improvement-salesperson", "own expiration"],
  [
    "Notify CSLB when employing a registered home improvement salesperson",
    "employs-home-improvement-salesperson",
    "before a registered",
  ],
  ["Check California DIR public works contractor registration", "public-works-maintenance", "over $15,000"],
  [
    "Submit certified payroll for covered California public works",
    "public-works-construction",
    "at least monthly",
  ],
  [
    "Check the special California service-and-repair agreement",
    "home-improvement-service-repair",
    "$750 or less",
  ],
] as const;
describe("California contractor filing and renewal corrections (batch 157)", () => {
  it.each(cases)("scopes %s to the correct event or role", (title, activity, detail) => {
    const p = { ...contractor, activities: [activity] };
    const item = of(p, title);
    expect(item).toMatchObject({ jurisdiction: "state", kind: "prompt", provenance: { checkedOn: asOf } });
    expect(item?.description).toContain(detail);
    expect(item?.due).toBeUndefined();
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(of(contractor, title)).toBeUndefined();
    expect(of({ ...p, state: "NV", city: "Las Vegas", county: "Clark" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some(
        (event) => event.title === title,
      ),
    ).toBe(false);
  });
  it("uses month end for an active contractor license and keeps the inactive term separate", () => {
    const title = "Obtain a California CSLB contractor license";
    const active = of(contractor, title);
    expect(active?.description).toContain("last day of its issue month");
    expect(active?.due).toMatchObject({ type: "relative", from: "license_issued", day: -1 });
    expect(nextDueDate(active!.due!, { asOf, biennial: true, licenseIssuedOn: "2025-02-04" })).toBe(
      "2027-02-28",
    );
    expect(of(contractor, "Obtain contractor license or registration (California)")).toBeUndefined();
    const inactive = { ...contractor, activities: ["cslb-inactive-license"] };
    expect(of(inactive, title)).toBeUndefined();
    expect(of(inactive, "Check the four-year CSLB inactive license renewal")?.description).toContain(
      "not authority to bid",
    );
    const fallback = of(
      { ...contractor, naics: undefined },
      "Check your California contractor license and renewal status",
    );
    expect(fallback).toMatchObject({ kind: "prompt" });
    expect(fallback?.due).toBeUndefined();
  });
  it("keeps the classification exception separate from general employer coverage", () => {
    const title = "Check the CSLB workers’ compensation filing for your license";
    const sole = {
      ...contractor,
      entityType: "sole_proprietorship" as const,
      employeeCount: 0,
      licenseClass: "C-39",
    };
    const item = of(sole, title);
    expect(item?.description).toContain("C-61/D-49 generally need proof even without employees");
    expect(item?.description).toContain("home-state proof of coverage");
    expect(item?.description).toContain("employees do not reside in California");
    expect(item?.description).toContain("file an exemption certification");
    expect(localizeText(item?.description ?? "", es)).toContain("certificación de exención");
    expect(of({ ...sole, activities: ["cslb-inactive-license"] }, title)).toBeUndefined();
    expect(of({ ...sole, naics: "541611", industry: undefined }, title)).toBeUndefined();
  });
  it("keeps payroll filing separate from registration and salesperson notices separate from personal registration", () => {
    const work = { ...contractor, activities: ["public-works"] };
    expect(of(work, "Submit certified payroll for covered California public works")).toBeDefined();
    expect(of(work, "Check California DIR public works contractor registration")?.description).toContain(
      "one, two or three years",
    );
    const employer = { ...contractor, activities: ["employs-home-improvement-salesperson"] };
    expect(
      of(employer, "Notify CSLB when employing a registered home improvement salesperson")?.description,
    ).toContain("within 90 days");
    expect(of(employer, "Register as a California home improvement salesperson")).toBeUndefined();
  });
});
