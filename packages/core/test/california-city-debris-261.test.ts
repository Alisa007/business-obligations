import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Chula Vista",
    "San Diego",
    "File Chula Vista’s waste report and check the deposit deadline",
    "For covered projects, get the Waste Management Report approved before the permit. Recycle or reuse 100% of inert materials and at least 65% of the rest. Retain weight tickets and check the 30-day refund documentation window and the separate rule for phased occupancy.",
    "https://www.chulavistaca.gov/1038/Construction-Demolition-Debris",
    "new_construction",
    "filing",
  ],
  [
    "Escondido",
    "San Diego",
    "Submit Part 1 of Escondido’s construction waste plan",
    "For covered work, submit Part 1 of the city’s Construction Waste Management Plan for approval before the building or demolition permit is issued. Plan to reuse, salvage or recycle at least 65% of covered debris. Keep hazardous materials out of the ordinary construction debris stream.",
    "https://www.escondido.gov/648/Construction-Demolition-Debris",
    "new_construction",
    "filing",
  ],
  [
    "La Mesa",
    "San Diego",
    "Check La Mesa’s 75% construction debris target and deposit",
    "La Mesa requires covered permit applicants to divert at least 75% of job-site construction and demolition debris. The city bases the recycling deposit on project type and area. Use its tracking table to document recycling, salvage, on-site reuse or donation for the refund.",
    "https://cityoflamesa.gov/66/Construction-Demolition-Recycling",
    "new_construction",
    "filing",
  ],
  [
    "Lemon Grove",
    "San Diego",
    "Check Lemon Grove’s two debris diversion targets",
    "For covered construction or demolition, use the city’s Waste Management Plan form. Lemon Grove specifies at least 75% diversion by weight for construction and demolition debris and 100% for land-clearing debris. Keep the two material categories separate when planning and documenting disposal.",
    "https://www.lemongrove.ca.gov/living-in-lemon-grove/trash-recycling/construction-demolition-debris/",
    "new_construction",
    "filing",
  ],
  [
    "Imperial Beach",
    "San Diego",
    "Check Imperial Beach’s construction waste plan thresholds",
    "Imperial Beach identifies projects over $25,000 or at least 2,500 square feet, city-sponsored projects and work governed by CALGreen for its diversion program. Use the city’s Waste Management Plan as applicable and arrange collection through EDCO or self-haul to an approved processor.",
    "https://www.imperialbeachca.gov/216/Construction-Demolition-Recycling",
    "new_construction",
    "filing",
  ],
  [
    "Santee",
    "San Diego",
    "Check Santee’s construction debris deposit and proof",
    "For covered permits, Santee collects a debris deposit at issuance based on project type and size. The city lists demolition, new buildings, additions and tenant improvements involving demolition, subject to exemptions. Submit evidence of at least 65% recycling or reuse by weight to request the full refund.",
    "https://www.cityofsanteeca.gov/departments/planning-building/construction-demolition-debris-recycling-program",
    "new_construction",
    "filing",
  ],
  [
    "Burlingame",
    "San Mateo",
    "Check Burlingame’s separate deposits and 60-day ticket deadline",
    "Submit the city’s Recycling and Waste Reduction Form before permitting. Burlingame calls for separate deposits when a project combines complete demolition and new construction. Keep the facility weight tickets and submit the documentation within 60 days of final Building Division signoff. Confirm the applicable CALGreen diversion standard as well.",
    "https://www.burlingame.org/DocumentCenter/View/5805/Recycling-Plan?bidId=",
    "new_construction",
    "filing",
  ],
  [
    "Turlock",
    "Stanislaus",
    "Use Turlock’s current construction waste plan and contractor acknowledgment",
    "For covered work, use Turlock’s 2025 CALGreen plan form. It gives a default mixed-debris tracking route through Turlock Scavenger; complete the alternative tracking, sorting and facility details if you select a different route. Collect all contractors’ signed acknowledgments for final inspection.",
    "https://www.turlock.ca.us/_pdf/files/WasteManagementPlan.pdf",
    "new_construction",
    "filing",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Use Richmond’s demolition waste recycling form",
    "For a Richmond demolition permit, use the city’s demolition permit procedure and its separately listed Construction and Demolition Waste Recycling Form. Check the city packet before submitting rather than using unincorporated Contra Costa County’s process.",
    "https://www.ci.richmond.ca.us/1351/Demolitions",
    "demolition",
    "filing",
  ],
  [
    "Windsor",
    "Sonoma",
    "Check Windsor’s approved construction debris boxes",
    "If hiring temporary construction or demolition debris collection in Windsor, use a company with an executed collection agreement with the town. Check with Public Works for an encroachment permit before putting a debris box in the public right-of-way. A box kept on private property does not trigger this stated right-of-way condition.",
    "https://www.townofwindsor.ca.gov/582/Debris-Box",
    "new_construction",
    "permit",
  ],
] as const;

const asOf = "2026-12-15";
it.each(cases)(
  "shows %s's project-specific recycling procedure",
  (city, county, title, description, source, projectType, category) => {
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      projectTypes: [projectType],
    };
    const read = (p: BusinessProfile) =>
      evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(profile);
    expect(item).toMatchObject({
      description,
      jurisdiction: "city",
      category,
      frequency: "per_event",
      ruleId: "local.seeded-city",
    });
    if (!item) {
      throw new Error("Missing local project procedure");
    }
    expect(item.url).toContain(source);
    expect(localizeText(item.title, es)).not.toBe(title);
    expect(localizeText(item.description, es)).not.toBe(description);
    expect(item.nextDue).toBeUndefined();
    expect(read({ ...profile, projectTypes: [] })).toBeUndefined();
    expect(read({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
    expect(read({ ...profile, projectTypes: ["roofing"], buildingUse: "residential" })).toBeUndefined();
    if (city === "Richmond") {
      expect(read({ ...profile, projectTypes: ["alteration"] })).toBeUndefined();
    }
    expect(planLaunch(profile, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title),
    ).toBe(false);
  },
);
