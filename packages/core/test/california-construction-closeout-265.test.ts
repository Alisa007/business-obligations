import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Chino Hills",
    "San Bernardino",
    "Use Chino Hills’ Green Halo before permit and final inspection",
    "For a covered project, submit the Waste Reduction Recycling Plan in Green Halo before permit issuance. Keep the receipts and weight tickets and upload them before final inspection. Check the city’s authorized facility and bin-service instructions.",
    "https://www.chinohills.org/2049/Construction-and-Demolition",
    "new_construction",
    "filing",
  ],
  [
    "La Habra",
    "Orange",
    "Get both signatures on La Habra’s construction recycling report",
    "For covered construction or demolition, record expected materials and disposal or recycling destinations in the city’s plan. Report actual quantities and destinations even when too little material is generated to warrant recycling. The owner and contractor sign the completed report before the certificate of occupancy.",
    "https://www.lahabraca.gov/DocumentCenter/View/15487/Construction-Demolition-Recycling-Plan-Form---2018?bidId=",
    "new_construction",
    "filing",
  ],
  [
    "San Anselmo",
    "Marin",
    "Keep San Anselmo’s debris form and receipts on site",
    "If your permit involves disposal of construction or demolition materials, use the town’s Construction and Demolition form. Keep the back of the form and disposal receipts on the job site and give them to the inspector at final inspection.",
    "https://www.townofsananselmo.org/207/Forms-Applications",
    "new_construction",
    "filing",
  ],
  [
    "Rancho Santa Margarita",
    "Orange",
    "Separate Rancho Santa Margarita’s estimated and actual debris worksheets",
    "For covered projects, submit the city’s construction and demolition permit packet and estimated tonnage worksheet. Keep weight tickets for both recycled and disposed materials and submit the actual tonnage worksheet and report summary at closeout. Confirm the city’s 60-day reporting window against your project’s final signoff.",
    "https://www.cityofrsm.org/DocumentCenter/View/400/Construction-and-Demolition-Permit-Application-Package-PDF",
    "new_construction",
    "filing",
  ],
  [
    "Larkspur",
    "Marin",
    "Use Larkspur-approved facilities and submit Green Halo before booking final inspection",
    "For covered work, submit your waste plan in Green Halo before receiving the permit. Verify the processing facility is on Larkspur’s approved list so its weight tickets count. Upload the tickets and submit the project for final review in Green Halo before scheduling the final building inspection.",
    "https://www.cityoflarkspur.org/DocumentCenter/View/21246/Green-Halo-Instructions",
    "new_construction",
    "filing",
  ],
  [
    "Moorpark",
    "Ventura",
    "Check Moorpark’s diversion deposit and 90-day refund window",
    "Ask Building and Safety whether a construction and demolition materials plan or refundable deposit applies. If a deposit applies, keep recycling gate receipts and request a refund within 90 days of final permit signoff. Use the city franchise for bin service unless the contractor’s own bins qualify as incidental to the permitted work.",
    "https://www.moorparkca.gov/165/Construction-Demolition-Management-Plans",
    "new_construction",
    "filing",
  ],
  [
    "Benicia",
    "Solano",
    "Document universal waste separately on Benicia nonresidential alterations",
    "For covered nonresidential additions and alterations, document proper handling and landfill diversion of universal waste such as lamps, batteries and electronics. Include the list of prohibited universal waste materials in the construction documents. This is separate from the ordinary construction-debris diversion record.",
    "https://www.ci.benicia.ca.us/constructionrecycling",
    "addition",
    "filing",
  ],
  [
    "Mill Valley",
    "Marin",
    "Check separate road and grading bond release steps in Mill Valley",
    "If your project requires a road or grading bond, check the city’s accepted forms of deposit. Request Public Works’ separate road-bond inspection after final Building Department approval. A grading bond may be returned earlier once permanent erosion controls are in place and no further site disturbance is planned.",
    "https://www.cityofmillvalley.gov/786/Security-Bond-Deposits",
    "new_construction",
    "recordkeeping",
  ],
  [
    "Thousand Oaks",
    "Ventura",
    "Submit the Thousand Oaks waste plan and review fee before the permit",
    "For covered work, submit a construction waste plan through Green Halo and pay the city review fee before permit issuance. Keep the facility weight tickets and submit them at closeout. Check the city’s distinct residential and nonresidential coverage thresholds, including for tenant improvements.",
    "https://toaks.gov/canddrecycling",
    "new_construction",
    "filing",
  ],
  [
    "La Palma",
    "Orange",
    "Get a La Palma dumpster permit only for public right-of-way placement",
    "Before placing a large trash bin in a street or other public right-of-way, obtain La Palma’s Dumpster Permit through the city’s online permitting portal. A bin on a private driveway or other private property does not require this placement permit.",
    "https://www.lapalmaca.gov/190/Public-Works-Permits",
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
      buildingUse: "commercial",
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
    if (city === "Benicia") {
      expect(read({ ...profile, buildingUse: "residential" })).toBeUndefined();
      expect(read({ ...profile, projectTypes: ["new_construction"] })).toBeUndefined();
    }
    expect(planLaunch(profile, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title),
    ).toBe(false);
  },
);
