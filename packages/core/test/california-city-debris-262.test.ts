import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Moreno Valley",
    "Riverside",
    "Use Moreno Valley’s two construction waste forms",
    "For covered work, submit the city’s construction waste diversion plan before permit issuance. Then obtain approval of the separate diversion report before final inspection or a certificate of occupancy. Use the city’s designated franchise hauler for disposal services.",
    "https://moval.org/resident_services/waste/construction-waste.html",
    "new_construction",
    "filing",
  ],
  [
    "Garden Grove",
    "Orange",
    "Use Garden Grove’s Green Halo and deposit procedure",
    "Ask at permit intake whether a waste plan is required. If it is, follow the city’s Green Halo and security deposit instructions. Keep the approved plan on site and upload eligible weight tickets or the diversion report. Check that the tickets identify Garden Grove as the origin and classify the load as construction and demolition debris.",
    "https://ggcity.org/sites/default/files/2025-cwmp-final.pdf",
    "new_construction",
    "filing",
  ],
  [
    "Menlo Park",
    "San Mateo",
    "Register covered debris projects in Menlo Park’s Green Halo",
    "For covered work, register the project and submit its waste plan in Green Halo before permit issuance. Upload images of the original facility weight tags with the Menlo Park job site as the origin. Tags classifying the load as garbage, municipal solid waste or alternative daily cover do not count toward diversion.",
    "https://www.menlopark.gov/Government/Departments/Community-Development/Building/Green-BuildingEnergy-Efficiencies-Information/Construction-and-Demolition-Recycling-Requirements",
    "new_construction",
    "filing",
  ],
  [
    "San Bruno",
    "San Mateo",
    "Use San Bruno’s staged debris recycling form",
    "For covered work, complete Part A of San Bruno’s Recycling and Waste Reduction Form before permit issuance. For demolition, the city packet directs you to submit Part B and its receipts within 60 days after demolition. Submit the applicable Part C documentation before final inspection. Check the current ordinance and fee schedule rather than relying on older rates in the handout.",
    "https://www.sanbruno.ca.gov/DocumentCenter/View/1278/Construction-and-Demolition-C-and-D-Debris-Recycling-Program-PDF",
    "new_construction",
    "filing",
  ],
  [
    "Vallejo",
    "Solano",
    "Separate Vallejo’s proposed waste plan from actual tonnage",
    "For a covered project, submit the estimated Waste Management Plan before permit issuance. Keep PDF weight tags from both recycling and disposal facilities for the final actual-tonnage review. If hiring a debris box, request a construction and demolition box from Recology Vallejo: a general debris box goes to landfill and does not earn diversion credit.",
    "https://www.cityofvallejo.net/our_city/departments_divisions/public_works_department/recycling/construction_and_demolition_debris_recycling",
    "new_construction",
    "filing",
  ],
  [
    "Gilroy",
    "Santa Clara",
    "Bring Gilroy demolition recycling receipts to final inspection",
    "For covered demolition, use Gilroy’s demolition procedure and track the recycling and disposal of nonhazardous debris. Keep receipts and invoices: the city collects construction waste recycling documentation at final inspection.",
    "https://www.cityofgilroy.org/DocumentCenter/View/11000/Demolition-Guidelines--Procedures-2019",
    "demolition",
    "filing",
  ],
  [
    "Concord",
    "Contra Costa",
    "Keep Concord’s inert debris target and refundable security separate",
    "For covered work, file the plan and final report in Concord’s Green Halo system. The city lists at least 65% overall diversion and a separate 75% target for inert debris, such as concrete and asphalt. Retain itemized receipts to document compliance and recover the performance security; the program fee is not refundable.",
    "https://www.cityofconcord.org/719/CD-Waste-Management",
    "new_construction",
    "filing",
  ],
  [
    "Oxnard",
    "Ventura",
    "Get Oxnard’s waste plan and closeout report approved separately",
    "For covered work, obtain Environmental Resources approval of the construction and demolition waste plan before receiving the building permit. After debris removal and before the certificate of occupancy, get the separate report approved, with weight slips or other accepted proof of where materials were delivered.",
    "https://www.oxnard.gov/permits",
    "new_construction",
    "filing",
  ],
  [
    "Healdsburg",
    "Sonoma",
    "Include Healdsburg’s waste plan in the demolition packet",
    "When applying for a covered total building demolition, use Healdsburg’s demolition packet and include the attached Construction Waste Management Plan with the application. Keep verifiable recycling and disposal documentation for the city’s final inspection.",
    "https://www.ci.healdsburg.ca.us/DocumentCenter/View/17211/Demolition-Permit-Submittal-Requirementspdf",
    "demolition",
    "filing",
  ],
  [
    "Millbrae",
    "San Mateo",
    "File Millbrae’s debris-box acknowledgment and final waste summary",
    "For covered work, obtain waste plan approval and file the debris-box acknowledgment before the building permit. Submit the final summary with weight tags before scheduling final inspection. For a complete demolition, the city instead requires the summary within 30 days after completion.",
    "https://www.ci.millbrae.ca.us/DocumentCenter/View/1462/Waste-Management-Plan-Prior-to-Permit-Issuance-PDF",
    "new_construction",
    "filing",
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
    if (projectType === "demolition") {
      expect(read({ ...profile, projectTypes: ["alteration"] })).toBeUndefined();
    }
    expect(planLaunch(profile, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title),
    ).toBe(false);
  },
);
