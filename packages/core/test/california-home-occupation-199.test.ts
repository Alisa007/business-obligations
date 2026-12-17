import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Los Gatos",
    "Santa Clara",
    "Include the Los Gatos home occupation form in your business license filing",
    "https://www.losgatosca.gov/924/Applications-Information",
    "For a covered business based at a Los Gatos residenc",
  ],
  [
    "Woodside",
    "San Mateo",
    "Get Woodside’s home occupation permit and renew it with the business license",
    "https://woodsideca.gov/393/Permits",
    "Apply to Woodside Planning for a covered home occupa",
  ],
  [
    "Gustine",
    "Merced",
    "Obtain Gustine’s home occupation permit as well as the business license",
    "https://www.cityofgustine.com/files/documents/HowToDiagram-LicenseTypes1741111216081926AM.pdf",
    "If you run a covered business from a Gustine residen",
  ],
  [
    "San Juan Bautista",
    "San Benito",
    "Use San Juan Bautista’s Planning application for a home occupation",
    "https://cms6.revize.com/revize/sanjuanbautistaca/document_center/Departments/Planning/210625%20Home%20Occupation.pdf",
    "For a covered business at a city residence, use the ",
  ],
  [
    "Hollister",
    "San Benito",
    "Obtain Hollister’s Planning permit for a business based at home",
    "https://files.hollister.ca.gov/government/departments/development_services/planning/starting_a_business.php",
    "If a covered business is based at a residence inside",
  ],
  [
    "Gonzales",
    "Monterey",
    "Apply to Gonzales Planning for a home occupation permit",
    "https://gonzalesca.gov/services/finance/business-license",
    "A covered business based at a residence within Gonza",
  ],
  [
    "Livingston",
    "Merced",
    "Use Livingston’s home occupation permit application",
    "https://www.cityoflivingston.org/media/10021",
    "For a covered business operated from a Livingston re",
  ],
] as const;
describe("California city home-business pathways (batch 199)", () => {
  it.each(rows)(
    "shows %s home instructions for a covered home-business profile (%s, %s)",
    (city, county, title, source, detail) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        homeBased: true,
      };
      const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
      const item = items(p).find((x) => x.title === title);
      expect(item).toMatchObject({
        kind: "prompt",
        jurisdiction: "city",
        frequency: "once",
        obligationType: "home_occupation",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(item?.ruleId).toBe("local.seeded-city");
      expect(JSON.stringify(item)).toContain(source);
      expect(item?.description).toContain(detail);
      expect(
        items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
      ).toHaveLength(1);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(true);
      expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
        false,
      );
      expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
      expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title)).toBe(
        false,
      );
    },
  );
});

describe("Los Angeles County business licensing and address routing", () => {
  const profile: BusinessProfile = { state: "CA", county: "Los Angeles", entityType: "llc" };
  const title = "Check Los Angeles County’s list of licensed business activities";
  const items = (subject: BusinessProfile) => evaluate(subject, { asOf: date }).items;
  it.each(["Malibu", "Santa Clarita", "Westlake Village"])("screens %s by address and activity", (city) => {
    const subject = { ...profile, city };
    const item = items(subject).find((entry) => entry.ruleId === "local.business-license");
    expect(item).toMatchObject({ title, kind: "prompt", jurisdiction: "county" });
    expect(item?.description).toContain("not every business");
    expect(JSON.stringify(item)).toContain("ttc.lacounty.gov");
    expect(localizeText(item?.title ?? "", es)).not.toBe(item?.title);
    const food: BusinessProfile = { ...subject, activities: ["restaurant"] };
    expect(items(food).some((entry) => entry.title.includes("food establishment health permit"))).toBe(true);
    expect(items(food).some((entry) => entry.title === title)).toBe(true);
    expect(
      buildCalendar(food, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
    ).toBe(false);
  });
  it("does not invent a universal license for incorporated Calabasas", () => {
    const subject: BusinessProfile = {
      ...profile,
      city: "Calabasas",
      inUnincorporatedArea: false,
      activities: ["restaurant"],
    };
    expect(items(subject).some((entry) => entry.ruleId === "local.business-license")).toBe(false);
    expect(items(subject).some((entry) => entry.title.includes("food establishment health permit"))).toBe(
      true,
    );
    expect(items({ ...subject, inUnincorporatedArea: true }).some((entry) => entry.title === title)).toBe(
      true,
    );
  });
  it("does not infer unincorporated jurisdiction solely from the Canyon Country name", () => {
    expect(items({ ...profile, city: "Canyon Country" }).some((entry) => entry.title === title)).toBe(false);
    expect(
      items({ ...profile, city: "Canyon Country", inUnincorporatedArea: true }).some(
        (entry) => entry.title === title,
      ),
    ).toBe(true);
    expect(
      items({ ...profile, city: "Santa Clarita", inUnincorporatedArea: false }).some(
        (entry) => entry.title === title,
      ),
    ).toBe(true);
  });
  it("does not substitute LA County guidance in another county", () => {
    expect(
      items({ ...profile, city: "Westlake Village", county: "Ventura", inUnincorporatedArea: true }).some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
  });
});
