import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Indio",
    "Riverside",
    "Obtain Indio’s short-term rental approvals",
    "https://ecode360.com/52274769",
    "former owner",
    "permit",
  ],
  [
    "Indio",
    "Riverside",
    "Renew Indio’s short-term rental permit",
    "https://ecode360.com/52274769",
    "60 days",
    "renewal",
  ],
  [
    "Coachella",
    "Riverside",
    "Obtain Coachella’s vacation rental permit",
    "https://www.coachella.org/departments/economic-development/short-term-rentals",
    "seasonal",
    "permit",
  ],
  [
    "Indian Wells",
    "Riverside",
    "Check Indian Wells’ minimum rental stay",
    "https://www.indianwellsca.gov/residents/short_term_residential_rentals.php",
    "29 nights",
    "permit",
  ],
  [
    "Desert Hot Springs",
    "Riverside",
    "Obtain Desert Hot Springs’ vacation rental permit",
    "https://ecode360.com/44889400",
    "before applying",
    "permit",
  ],
  [
    "Rancho Mirage",
    "Riverside",
    "Check Rancho Mirage’s short-term rental prohibition",
    "https://ecode360.com/43378002",
    "every zone",
    "restriction",
  ],
  [
    "Murrieta",
    "Riverside",
    "Check Murrieta’s vacation rental permit eligibility",
    "https://www.murrietaca.gov/stvr",
    "ER-1, ER-2 and RR",
    "permit",
  ],
  [
    "Temecula",
    "Riverside",
    "Check Temecula’s short-term rental prohibition",
    "https://www.temeculaca.gov/1241/Short-term-Rentals",
    "30 consecutive days",
    "restriction",
  ],
  [
    "Lake Elsinore",
    "Riverside",
    "Obtain Lake Elsinore’s short-term rental permit",
    "https://ecode360.com/47825147",
    "before advertising",
    "permit",
  ],
  [
    "Yucca Valley",
    "San Bernardino",
    "Obtain Yucca Valley’s vacation rental permit",
    "https://www.yucca-valley.org/business/short-term-vacation-rental",
    "single-family",
    "permit",
  ],
] as const;
const asOf = "2026-12-16";

it.each(cases)(
  "checks %s’s relevant rental permit requirements (%s)",
  (city, county, title, source, marker, kind) => {
    const base: BusinessProfile = { state: "CA", city, county, entityType: "llc" };
    const p: BusinessProfile = { ...base, activities: ["short-term-vacation-rental"] };
    const read = (profile: BusinessProfile) =>
      evaluate({ ...profile, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({
      jurisdiction: "city",
      ruleId: "local.seeded-city",
      frequency: kind === "renewal" ? "ongoing" : "per_event",
      description: expect.stringContaining(marker),
      url: expect.arrayContaining([source]),
    });
    if (!item?.description) {
      throw new Error("Missing localized requirement");
    }
    expect(localizeText(item.title, es)).not.toBe(item.title);
    expect(localizeText(item.description, es)).not.toBe(item.description);
    expect(read({ ...base, activities: ["hotel"], naics: "721110" })).toBeUndefined();
    expect(read({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(item.nextDue).toBeUndefined();
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
    if (kind !== "renewal") {
      expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    }
  },
);
