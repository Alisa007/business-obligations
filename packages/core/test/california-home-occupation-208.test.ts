import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Gridley",
    "Butte",
    "Submit Gridley’s signed home occupation permit application",
    "https://gridley.ca.us/public/uploads/pdfs/Home_Occupation_Permit.pdf#page=2",
    "city",
    "",
  ],
  [
    "Anderson",
    "Shasta",
    "Obtain Anderson’s home occupation approval and keep the license current",
    "https://cms3.revize.com/revize/andersoncanew/Ord_No._830%20Home%20Occupation%20Permits.pdf#page=2",
    "city",
    "",
  ],
  [
    "Del Rey Oaks",
    "Monterey",
    "Check Del Rey Oaks’s residential use permit and annual review",
    "https://www.delreyoaks.org/media/10416#page=98",
    "city",
    "",
  ],
  [
    "Colusa",
    "Colusa",
    "Check the City of Colusa’s home occupation permit exception",
    "https://mccmeetingspublic.blob.core.usgovcloudapi.net/colusaca-meet-e9c404deaff04cb4ab66326b48c2c500/ITEM-Attachment-001-e8a62736072d4e0dad911bed9fc4da51.pdf#page=3",
    "city",
    "",
  ],
  [
    "Susanville",
    "Lassen",
    "Check Susanville’s standard or conditional home occupation permit",
    "https://ecode360.com/44219637",
    "city",
    "",
  ],
  [
    "Holtville",
    "Imperial",
    "Check Holtville’s zoning standards for work at a residence",
    "https://ecode360.com/48110313",
    "city",
    "",
  ],
  [
    "La Canada Flintridge",
    "Los Angeles",
    "Apply for La Cañada Flintridge’s home occupation permit",
    "https://www.lcf.ca.gov/wp-content/uploads/2019/08/Home-Occupation-Permit-Applicaiton.pdf#page=1",
    "city",
    "",
  ],
  [
    "Portola Valley",
    "San Mateo",
    "Identify a Portola Valley home occupation on the business license application",
    "https://www.portolavalley.net/home/showpublisheddocument/197/637957445828500000#page=1",
    "city",
    "",
  ],
  [
    "Grimes",
    "Colusa",
    "Check Colusa County’s home occupation permit or registration",
    "https://ecode360.com/50857438",
    "county",
    "Colusa",
  ],
  [
    "Hamilton City",
    "Glenn",
    "Use Glenn County’s home occupation permit packet",
    "https://www.countyofglenn.net/sites/default/files/Home%20Occupation%20Permit%20Application.pdf#page=6",
    "county",
    "Willows",
  ],
] as const;
describe("California home-business approvals (batch 208)", () => {
  it.each(rows)(
    "routes a covered home business in %s",
    (city, county, title, source, jurisdiction, incorporatedCity) => {
      const isCounty = jurisdiction === "county";
      const p: BusinessProfile = {
        state: "CA",
        county,
        city,
        homeBased: true,
        entityType: "llc",
        inUnincorporatedArea: isCounty,
      };
      const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
      const own = items(p).filter(
        (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
      );
      expect(own).toHaveLength(1);
      expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
      expect(JSON.stringify(own[0])).toContain(source);
      expect(localizeText(own[0]?.description ?? "", es)).not.toBe(own[0]?.description);
      expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
      expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
      expect(
        items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
          (x) => x.title === title,
        ),
      ).toBe(false);
      expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
        false,
      );
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
