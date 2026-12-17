import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [city: string, home: boolean | null, kind: string, title: string, source: string];
const rows: readonly Row[] = [
  [
    "Adelanto",
    false,
    "zoning",
    "Check Adelanto Planning’s commercial-site zoning clearance",
    "Zoning%20Clearance%20Review_2024.pdf",
  ],
  [
    "Banning",
    true,
    "home_occupation",
    "Get the Banning home occupation permit through SmartGov",
    "https://banningca.gov/964/Steps-to-Starting-Your-Business",
  ],
  [
    "Beaumont",
    false,
    "zoning",
    "Start Beaumont commercial licensing with zoning verification",
    "https://beaumontca.gov/71/Business-Licenses",
  ],
  [
    "Calimesa",
    null,
    "business_license",
    "Apply for a Calimesa business license before opening",
    "https://calimesa.gov/168/Business-Licenses",
  ],
  [
    "Calimesa",
    true,
    "home_occupation",
    "Obtain Calimesa home occupation approval before the business license",
    "https://ecode360.com/50359550",
  ],
  [
    "Calimesa",
    false,
    "certificate_of_occupancy",
    "Check Calimesa’s commercial certificate of occupancy packet",
    "Certificate-of-Occupancy-Business-License-Packet-PDF",
  ],
  [
    "Hemet",
    false,
    "certificate_of_occupancy",
    "Check Hemet’s certificate of occupancy for commercial premises",
    "https://www.hemetca.gov/DocumentCenter/View/10359/CERTIFICATE-OF-OCCUPANCY-PACKET-UPDATED-90624-1",
  ],
  [
    "Hemet",
    true,
    "home_occupation",
    "Get Hemet’s home occupation approval for a city residence",
    "https://hemetca.gov/DocumentCenter/View/685/Home-Occupation-Permit",
  ],
  [
    "San Jacinto",
    true,
    "home_occupation",
    "Check San Jacinto’s Planning review for a home business license",
    "https://ecode360.com/48631240",
  ],
  [
    "San Jacinto",
    false,
    "certificate_of_occupancy",
    "Check San Jacinto’s occupancy approval before moving into a business space",
    "BLNonProfitPk.pdf",
  ],
];
const matches = (profile: BusinessProfile, title: string) =>
  evaluate(profile, { asOf: date }).items.find((item) => item.title === title);

const location = (city: string): BusinessProfile => ({
  state: "CA",
  city,
  county: city === "Adelanto" ? "San Bernardino" : "Riverside",
  entityType: "llc",
  naics: "541511",
});

describe("California business premises and startup permits (batch 175)", () => {
  it.each(rows)(
    "matches location, premises, government evidence and Spanish in %s",
    (city, home, kind, title, source) => {
      const p = { ...location(city), ...(home === null ? {} : { homeBased: home }) };
      const item = matches(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(matches({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(matches({ ...p, city: "Palo Alto", county: "Santa Clara" }, title)).toBeUndefined();
      if (home !== null) {
        expect(matches({ ...p, homeBased: !home }, title)).toBeUndefined();
      }
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );

  it("keeps Calimesa’s initial business license separate from a renewal and permit timing", () => {
    const p = { ...location("Calimesa"), homeBased: true };
    const steps = planLaunch(p, { startDate: date }).steps;
    const initial = steps.find(
      (x) => x.item.title === "Apply for a Calimesa business license before opening",
    );
    const renewal = steps.find((x) => x.item.title === "Use Calimesa’s OpenGov renewal process");
    expect(initial?.phase).toBe("license");
    expect(renewal?.phase).toBe("operate");
    expect(renewal?.dependsOn).toContain(initial?.item.id);
    expect(
      matches(p, "Obtain Calimesa home occupation approval before the business license")?.description,
    ).toContain("after the approved home permit takes effect");
  });

  it("does not treat a general business license as permission to use commercial premises", () => {
    const p = { ...location("San Jacinto"), homeBased: false };
    expect(
      matches(p, "Check San Jacinto’s occupancy approval before moving into a business space")?.description,
    ).toContain("is not permission");
    expect(
      matches(
        { ...location("Adelanto"), homeBased: false },
        "Check Adelanto Planning’s commercial-site zoning clearance",
      )?.description,
    ).toContain("This is not the business license");
  });
});
