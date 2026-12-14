import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Larkspur",
    "Marin",
    "Submit Larkspur’s Home Occupation Form with the license application",
    "https://www.larkspur.ca.gov/249/Business-License-Information",
  ],
  [
    "Mill Valley",
    "Marin",
    "Apply for Mill Valley’s home occupation permit through Business Licenses",
    "https://www.cityofmillvalley.gov/474/In-Homes",
  ],
  [
    "San Anselmo",
    "Marin",
    "Include San Anselmo’s home occupation application with your license paperwork",
    "https://www.sananselmo.gov/1180/Planning-Forms",
  ],
  [
    "Sausalito",
    "Marin",
    "Select Sausalito’s Home Occupation permit type for a residential business",
    "https://www.sausalito.gov/home/showpublisheddocument/32406/638168190589730000#page=1",
  ],
  [
    "Tiburon",
    "Marin",
    "Obtain Tiburon’s home occupation permit and business license before opening",
    "https://www.townoftiburon.org/DocumentCenter/View/870/Home-Occupation-Application#page=2",
  ],
  [
    "Corte Madera",
    "Marin",
    "Submit Corte Madera’s Home Occupation Form for the proposed business and address",
    "https://cortemadera.hdlgov.com/base64files/BUSINESSLICENSE_FORM_1.pdf#page=1",
  ],
  [
    "Ross",
    "Marin",
    "Get Ross’s home occupation permit before the annual business license",
    "https://www.townofross.org/sites/default/files/fileattachments/planning/page/133/planning_frequently_asked_questions.pdf#page=2",
  ],
  [
    "Huron",
    "Fresno",
    "Obtain Huron’s home occupation permit before the business license",
    "https://library.municode.com/ca/huron/codes/code_of_ordinances?nodeId=TIT17ZO",
  ],
  [
    "Portola",
    "Plumas",
    "File Portola’s dedicated home occupation permit application",
    "https://cityofportola.specialdistrict.org/files/1d2e70429/home_occupation_permit_0.pdf",
  ],
] as const;
describe("California home-business approvals (batch 211)", () => {
  it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
    const p: BusinessProfile = {
      state: "CA",
      county,
      city,
      homeBased: true,
      entityType: "llc",
      inUnincorporatedArea: false,
    };
    const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
    const own = items(p).filter((x) => x.jurisdiction === "city" && x.obligationType === "home_occupation");
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
    expect(JSON.stringify(own[0])).toContain(source);
    expect(localizeText(own[0]?.description ?? "", es)).not.toBe(own[0]?.description);
    expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
    expect(items({ ...p, inUnincorporatedArea: true }).some((x) => x.title === title)).toBe(false);
    expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
      false,
    );
    expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  });
});

it("keeps Fairfax's home occupation fee guidance on the town license", () => {
  const p: BusinessProfile = {
    state: "CA",
    county: "Marin",
    city: "Fairfax",
    homeBased: true,
    entityType: "llc",
  };
  const license = evaluate(p, { asOf: date }).items.find(
    (x) => x.title === "Obtain and renew a Fairfax business license",
  );
  expect(license?.description).toContain("specific license fee by resolution");
  expect(JSON.stringify(license)).toContain(
    "https://codelibrary.amlegal.com/codes/fairfax/latest/fairfax_ca/0-0-0-1535",
  );
  expect(localizeText(license?.description ?? "", es)).toContain("tarifa de licencia por resolución");
  expect(
    buildCalendar(p, { from: date, to: "2027-02-01" }).events.some((x) => x.title === license?.title),
  ).toBe(true);
});
