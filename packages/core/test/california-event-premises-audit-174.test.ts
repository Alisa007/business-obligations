import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((i) => i.title === title);
type AuditRow = readonly [string, Partial<BusinessProfile>, string, string];
const rows: readonly AuditRow[] = [
  [
    "Apple Valley",
    {},
    "Apply for an Apple Valley business license before starting",
    "https://applevalley.org/business/business-license/",
  ],
  [
    "Apple Valley",
    { homeBased: false },
    "Check the Apple Valley certificate of occupancy for business premises",
    "https://applevalley.org/business/business-license/",
  ],
  [
    "Apple Valley",
    { homeBased: true },
    "File Apple Valley’s home occupation form and get owner consent if renting",
    "Home-Occupation-Permit-Cottage-Food-Operations.pdf",
  ],
  [
    "Apple Valley",
    { activities: ["sidewalk-vendor"] },
    "Obtain Apple Valley’s sidewalk vending permit",
    "TIT5BURE_CH5.08SIVE",
  ],
  [
    "Apple Valley",
    { activities: ["event-organizer"] },
    "Check the Town of Apple Valley permit for a temporary special event",
    "SpecialEventPermit-6124.pdf",
  ],
  [
    "Apple Valley",
    { activities: ["special-event"] },
    "Check Apple Valley Fire Protection District approval for the event setup",
    "https://avfpd.org/special-event-application/",
  ],
  [
    "Twentynine Palms",
    { homeBased: false },
    "Confirm your proposed Twentynine Palms business location with the city",
    "https://www.ci.twentynine-palms.ca.us/new-business-checklist",
  ],
  [
    "Big Bear Lake",
    { activities: ["event-organizer"] },
    "Check the Big Bear Lake permit for a major special event",
    "major-special-event-application-packet",
  ],
  [
    "Big Bear Lake",
    { activities: ["sidewalk-vending"] },
    "Obtain Big Bear Lake’s sidewalk vending permit before vending",
    "Ordinance_No_2019-470_Sidewalk_Vending.pdf",
  ],
  [
    "Yucca Valley",
    { activities: ["public-event"] },
    "Check Yucca Valley Planning’s permit for each temporary special event",
    "0-0-0-16467",
  ],
];

const profile = (city: string, extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  city,
  county: "San Bernardino",
  state: "CA",
  entityType: "llc",
  naics: "541511",
  ...extra,
});

describe("San Bernardino city event and premises guidance (batch 174)", () => {
  it.each(rows)(
    "verifies jurisdiction, official source, and undated guidance in %s",
    (city, extra, title, url) => {
      const p = profile(city, extra);
      const item = find(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(url);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(find({ ...p, city: "Los Angeles", county: "Los Angeles" }, title)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      if (extra.activities) {
        expect(find({ ...p, activities: ["consulting"] }, title)).toBeUndefined();
      }
      if (typeof extra.homeBased === "boolean") {
        expect(find({ ...p, homeBased: !extra.homeBased }, title)).toBeUndefined();
      }
      expect(
        buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
      ).toBe(false);
    },
  );

  it("separates first-time Apple Valley licensing from anniversary renewal", () => {
    const p = profile("Apple Valley");
    const initial = find(p, rows[0]![2]);
    const renewal = find(p, "Renew Apple Valley’s business license on its anniversary");
    expect(initial?.description).toContain("based elsewhere");
    expect(renewal?.description).toContain("issue date");
    const items = planLaunch(p, { startDate: date }).steps;
    expect(items.find((item) => item.item.title === rows[0]![2])?.phase).toBe("license");
    expect(items.find((item) => item.item.title === renewal?.title)?.phase).toBe("operate");
  });

  it("does not turn the event guidance into unconditional permits or deadlines", () => {
    expect(
      find(profile("Apple Valley", { activities: ["special-event"] }), rows[5]![2])?.description,
    ).toContain("If required");
    expect(
      find(profile("Big Bear Lake", { activities: ["event-organizer"] }), rows[7]![2])?.description,
    ).toContain("classifies your event as major");
    expect(
      find(profile("Big Bear Lake", { activities: ["sidewalk-vendor"] }), rows[8]![2])?.description,
    ).toContain("permitted special events");
    expect(
      find(profile("Yucca Valley", { activities: ["event-organizer"] }), rows[9]![2])?.description,
    ).toContain("unless an exception applies");
  });
});
