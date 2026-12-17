import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [city: string, home: boolean, kind: string, title: string, source: string];
const rows: readonly Row[] = [
  [
    "Cathedral City",
    true,
    "home_occupation",
    "Apply for Cathedral City’s in-town home occupation permit",
    "https://www.cathedralcity.gov/departments/financial-services-department/business-license",
  ],
  [
    "Cathedral City",
    false,
    "certificate_of_occupancy",
    "Include Cathedral City’s occupancy clearance form for commercial licensing",
    "https://www.cathedralcity.gov/departments/financial-services-department/business-license",
  ],
  [
    "Palm Springs",
    true,
    "home_occupation",
    "Apply through Palm Springs business licensing for a home occupation permit",
    "https://ecode360.com/42991883",
  ],
  [
    "Desert Hot Springs",
    false,
    "certificate_of_occupancy",
    "Check Desert Hot Springs commercial occupancy before the business license",
    "https://ecode360.com/43993525",
  ],
  [
    "Indio",
    false,
    "zoning",
    "Complete Indio’s commercial-location code review for business licensing",
    "https://www.indio.org/departments/finance/licenses-permits/business-license-information",
  ],
  [
    "Indio",
    true,
    "home_occupation",
    "Obtain Indio’s home occupation approval and separate business license",
    "https://ecode360.com/47647900",
  ],
  [
    "Palm Desert",
    false,
    "zoning",
    "Check Palm Desert Planning approval before licensing a commercial site",
    "https://www.palmdesert.gov/businesses/start-a-business",
  ],
  [
    "Palm Desert",
    true,
    "home_occupation",
    "Check Palm Desert’s home occupation permit for a residential business address",
    "https://www.palmdesert.gov/businesses/business-licenses",
  ],
  [
    "La Quinta",
    false,
    "zoning",
    "Confirm zoning for a physical La Quinta location before applying for the license",
    "https://www.laquintaca.gov/business/the-hub-permit-center/business-license/business-license",
  ],
  [
    "La Quinta",
    true,
    "home_occupation",
    "Get the La Quinta home occupation permit and property inspection",
    "https://www.laquintaca.gov/business/the-hub-permit-center/business-license/business-license",
  ],
];
const profile = (city: string, home: boolean): BusinessProfile => ({
  state: "CA",
  county: "Riverside",
  city,
  homeBased: home,
  entityType: "llc",
  naics: "541511",
});
const get = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((x) => x.title === title);
describe("Coachella Valley city premises licensing (batch 176)", () => {
  it.each(rows)(
    "limits %s guidance to the correct premises and jurisdiction",
    (city, home, kind, title, source) => {
      const p = profile(city, home);
      const item = get(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(get({ ...p, city: "Banning" }, title)).toBeUndefined();
      expect(get({ ...p, homeBased: !home }, title)).toBeUndefined();
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );

  it("keeps the Palm Desert home daycare exemption and discrete Indio home license", () => {
    expect(
      get(
        profile("Palm Desert", true),
        "Check Palm Desert’s home occupation permit for a residential business address",
      )?.description,
    ).toContain("do not need a city business license or special permit");
    expect(
      get(profile("Indio", true), "Obtain Indio’s home occupation approval and separate business license")
        ?.description,
    ).toContain("separately requires a city business license");
  });

  it("does not assign the commercial process to a residence or imply an extra permit for La Quinta zoning", () => {
    expect(
      get(
        profile("Cathedral City", true),
        "Include Cathedral City’s occupancy clearance form for commercial licensing",
      ),
    ).toBeUndefined();
    expect(
      get(
        profile("La Quinta", false),
        "Confirm zoning for a physical La Quinta location before applying for the license",
      )?.description,
    ).toContain("not a claim that the City always requires a separate zoning permit");
  });
});
