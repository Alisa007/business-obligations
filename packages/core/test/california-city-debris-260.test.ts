import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Daly City",
    "San Mateo",
    "Check Daly City’s construction debris deposit and refund",
    "For covered building or demolition permits, Daly City collects a recycling deposit when the permit is issued. For plan-review permits, submit the refund request and recycling or reuse receipts before final inspection. For a quick permit with a deposit, submit them within 120 days after final inspection to avoid forfeiting the refund.",
    "https://dalycity.org/275/Construction-Demolition-Debris-Recycling",
    "new_construction",
  ],
  [
    "Alameda",
    "Alameda",
    "File Alameda’s construction debris plan and weight tickets",
    "For covered projects within the City of Alameda, submit the Waste Management Plan in the city’s Waste Tracking system before work begins. Reuse or recycle 95% of concrete and asphalt and 65% of other construction debris hauled from the site. Report all hauled waste and submit receipts and weight tickets before final inspection.",
    "https://www.alamedaca.gov/Departments/Public-Works-Department/Zero-Waste-Program-and-Services/CD",
    "new_construction",
  ],
  [
    "Napa",
    "Napa",
    "Check the City of Napa’s debris reduction and recycling plan",
    "For work within the City of Napa, get the city’s Waste Reduction and Recycling Plan approved before issuance of a covered building or demolition permit. The city identifies projects expected to exceed $100,000 or 5,000 square feet; retain weight tickets and source-separate the materials the city specifies. Check the applicable CALGreen minimum as well as the local ordinance.",
    "https://www.cityofnapa.org/709/Development-Information-Construction-Dem",
    "new_construction",
  ],
  [
    "Woodland",
    "Yolo",
    "Use Woodland’s Green Halo construction debris plan and report",
    "Since April 1, 2026, Woodland uses Green Halo to approve the Waste Reduction and Recycling Plan and final report for covered projects. Pay the required administrative fee and recycling deposit at permit issuance, keep proof of diversion and document at least 65% reuse or recycling. Check the city’s separate soil and land-clearing requirement and the ordinance exemptions.",
    "https://www.cityofwoodland.gov/494/Construction-Demolition-Recycling",
    "new_construction",
  ],
  [
    "San Mateo",
    "San Mateo",
    "File the City of San Mateo’s waste plan and deposit",
    "For building permits covered by the City of San Mateo’s ordinance, submit the city’s Recycling and Waste Reduction Plan through Waste Tracking and post the security deposit. Provide proof of the required diversion rate at final inspection to qualify for the deposit return. Use the city’s process, not the unincorporated county plan.",
    "https://www.cityofsanmateo.org/2175/Construction-Demolition",
    "new_construction",
  ],
  [
    "Irvine",
    "Orange",
    "Use Irvine’s online waste plan and final compliance report",
    "Check Irvine’s Waste Assessment for the project categories covered by the city ordinance. Use the online Waste Management Plan, not the old spreadsheet, and obtain approval before permit issuance. The city collects the refundable deposit after plan review; submit the final compliance report and disposal and diversion tickets for the refund.",
    "https://www.cityofirvine.gov/sustainability-division/ordinance-and-requirements",
    "new_construction",
  ],
  [
    "Palo Alto",
    "Santa Clara",
    "Check Palo Alto’s salvage survey before complete building removal",
    "For complete removal of a covered residential or commercial structure, get a salvage survey from a city-approved reuse organization before applying for the removal permit. Palo Alto requires deconstruction and source separation rather than ordinary demolition for covered work. Before final inspection, upload salvage certification and material weights to Green Halo.",
    "https://www.paloalto.gov/Departments/Public-Works/Zero-Waste/Zero-Waste-Requirements-Guidelines/Deconstruction-Ordinance",
    "demolition",
  ],
  [
    "Ventura",
    "Ventura",
    "Use Ventura’s two construction debris forms",
    "For covered work in the City of Ventura, get Form 1, the Waste Management Plan, approved before the building permit is issued. Keep disposal and recycling weight tickets and submit Form 2 for approval before final inspection. The city lists Ventura Online Permit Services for both forms and requires its franchise hauler when using on-site collection.",
    "https://www.cityofventura.ca.gov/198/Construction-Demolition-Waste-Management",
    "new_construction",
  ],
  [
    "El Cerrito",
    "Contra Costa",
    "Check El Cerrito’s project thresholds for a Green Halo waste plan",
    "The city uses Green Halo at application for covered projects. It lists new residential buildings, increases in conditioned area or alterations of at least 1,000 square feet, residential projects valued at $50,000 or more, and nonresidential work. Residential re-roof-only projects do not require this plan. Check the city’s criteria and document the applicable 65% recycling or salvage of nonhazardous debris.",
    "https://elcerrito.gov/1791/Construction-and-Demolition-CD-Policy",
    "new_construction",
  ],
  [
    "San Ramon",
    "Contra Costa",
    "Check San Ramon’s waste plan for complete demolition or larger work",
    "San Ramon identifies complete demolition and other projects valued at $100,000 or more for a signed Waste Management Plan approved before permit issuance. Use the city’s Waste Tracking route and check its 65% reuse or recycling requirement. If hiring a debris hauler, choose one from the city’s permitted list.",
    "https://www.ci.san-ramon.ca.us/cms/one.aspx?objectId=11705543",
    "new_construction",
  ],
] as const;

const asOf = "2026-12-15";
it.each(cases)(
  "shows %s's project-specific recycling procedure",
  (city, county, title, description, source, projectType) => {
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
      category: "filing",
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
    if (city === "Palo Alto") {
      expect(read({ ...profile, projectTypes: ["alteration"] })).toBeUndefined();
    }
    expect(planLaunch(profile, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title),
    ).toBe(false);
  },
);
