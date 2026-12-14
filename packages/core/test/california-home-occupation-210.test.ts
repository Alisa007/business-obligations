import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Dunsmuir",
    "Siskiyou",
    "Obtain Dunsmuir’s home occupation permit and business license",
    "https://dunsmuirca.gov/s/City-of-Dunsmuir-Zoning-Code.pdf#page=161",
  ],
  [
    "Isleton",
    "Sacramento",
    "Check Isleton’s home occupation permit before opening",
    "https://www.cityofisleton.com/files/658f6bcc6/City-of-Isleton-Planning-Application-Fees-2_2_.pdf#page=1",
  ],
  [
    "Williams",
    "Colusa",
    "Check Williams’s residential home occupation standards",
    "https://library.municode.com/ca/williams/codes/code_of_ordinances?nodeId=TIT17ZO_CH17.07INRELEST",
  ],
  [
    "Redding",
    "Shasta",
    "Sign Redding’s home occupation affidavit before license issuance",
    "https://cms3.revize.com/revize/redding/Document%20Center/Departments/Development%20Services/Planning/Zoning%20Ordinance/Section%201843110%20Home%20Occup.pdf#page=4",
  ],
  [
    "Marysville",
    "Yuba",
    "Check Marysville’s home occupation review before business registration",
    "https://ecode360.com/48172294",
  ],
  ["Taft", "Kern", "Apply for Taft’s separate home occupancy permit", "https://www.cityoftaft.ca.gov/faqs"],
  [
    "Tehachapi",
    "Kern",
    "Use Tehachapi’s home occupation permit pathway",
    "https://tehachapi.hdlgov.com/Home/Home/",
  ],
  [
    "Windsor",
    "Sonoma",
    "Use Windsor’s home occupation permit application",
    "https://www.townofwindsor.ca.gov/1629/Planning-Permit-Center",
  ],
  [
    "Wasco",
    "Kern",
    "Apply for Wasco’s home occupation permit and business license",
    "https://www.cityofwasco.org/208/Planning-Division",
  ],
  [
    "Rosemead",
    "Los Angeles",
    "Use Rosemead’s home-based business license checklist",
    "https://www.cityofrosemead.org/UserFiles/Servers/Server_10034989/File/Gov/City%20Departments/Community%20Development/Business%20License/Licensing%20Fees/Fees.pdf#page=8",
  ],
] as const;
describe("California home-business approvals (batch 210)", () => {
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
