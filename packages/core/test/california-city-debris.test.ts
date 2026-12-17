import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// california-city-debris-260.test.ts
{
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
}

// california-city-debris-261.test.ts
{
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
}

// california-city-debris-262.test.ts
{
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
}
