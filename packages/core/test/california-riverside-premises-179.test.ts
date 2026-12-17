import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [city: string, home: boolean, kind: string, title: string, source: string];
const rows: readonly Row[] = [
  [
    "Canyon Lake",
    true,
    "home_occupation",
    "Use Canyon Lake’s home occupation packet for a residential business",
    "https://www.canyonlakeca.gov/vertical/Sites/%7B914485A7-E93B-4BFA-A369-593050FBB784%7D/uploads/Home_Occupation_BL_App._2024.pdf",
  ],
  [
    "Canyon Lake",
    false,
    "certificate_of_occupancy",
    "Include Canyon Lake’s commercial plot plan and verify occupancy",
    "https://www.canyonlakeca.gov/vertical/Sites/%7B914485A7-E93B-4BFA-A369-593050FBB784%7D/uploads/Commercial_BL_App._2024.pdf",
  ],
  [
    "Murrieta",
    true,
    "home_occupation",
    "Get Murrieta’s home occupation permit before the business license",
    "https://www.murrietaca.gov/DocumentCenter/View/3402/Home-Occupation-Permit-HOP-Form-with-Development-Code",
  ],
  [
    "Murrieta",
    false,
    "certificate_of_occupancy",
    "Verify Murrieta’s commercial zoning and occupancy before licensing the site",
    "https://www.murrietaca.gov/DocumentCenter/View/1862/Business-License-Requirements",
  ],
  [
    "Temecula",
    true,
    "home_occupation",
    "Submit Temecula’s Home Occupation Form with the business license application",
    "https://www.temeculaca.gov/640/Business-License-Instructions",
  ],
  [
    "Temecula",
    false,
    "certificate_of_occupancy",
    "Check Temecula’s Certificate of Occupancy for commercial openings and tenancy changes",
    "https://www.temeculaca.gov/640/Business-License-Instructions",
  ],
  [
    "Riverside",
    false,
    "certificate_of_occupancy",
    "Follow Riverside’s commercial new-tenant occupancy process",
    "https://riversideca.gov/cedd/sites/riversideca.gov.cedd/files/pdf/building/forms_handouts/Forms/142_NEW%20TENANT%20CERTIFICATE%20OF%20OCCUPANCY%20REQUESTS_V1.0.pdf",
  ],
  [
    "Wildomar",
    true,
    "home_occupation",
    "Obtain Wildomar’s home-based business permit and city registration",
    "https://ecode360.com/47202992",
  ],
  [
    "Palm Springs",
    false,
    "zoning",
    "Complete Palm Springs zoning review and fire inspection for a commercial license",
    "https://www.palmspringsca.gov/home/showpublisheddocument/92383/638924899221170000",
  ],
  [
    "Desert Hot Springs",
    true,
    "home_occupation",
    "Check the Desert Hot Springs home occupation rules",
    "https://ecode360.com/43993844",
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
describe("Riverside County city premises licensing (batch 179)", () => {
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

  it.each(rows.filter(([, home]) => home))(
    "keeps %s home licensing guidance off a confirmed family child care profile",
    (city, _home, _kind, title) => {
      const p: BusinessProfile = {
        state: "CA",
        county: "Riverside",
        city,
        homeBased: true,
        entityType: "llc",
        industry: "childcare",
        activities: ["family-child-care-home"],
      };
      expect(get(p, title)).toBeUndefined();
    },
  );

  it("retains the actual construction and no-construction pathways for a Riverside tenant", () => {
    const item = get(
      profile("Riverside", false),
      "Follow Riverside’s commercial new-tenant occupancy process",
    );
    expect(item?.description).toContain("no-construction occupancy form");
    expect(item?.description).toContain("change of use instead require construction plans");
  });

  it("does not treat the home permit as the same step as Wildomar business registration", () => {
    const item = get(
      profile("Wildomar", true),
      "Obtain Wildomar’s home-based business permit and city registration",
    );
    expect(item?.description).toContain("concurrent business registration");
    expect(item?.description).toContain("written permission");
  });
});
