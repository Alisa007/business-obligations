import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const fixtures = [
  ["Magalia", "Butte", ["administrative permit", "within 10 days", "6%", "2.5%"], 3],
  ["Twain Harte", "Tuolumne", ["every two years", "does not renew", "12%"], 1],
  ["Penn Valley", "Nevada", ["deed restrictions"], 0],
  ["Quincy", "Plumas", ["within 10 days", "3% tourism assessment"], 2],
] as const;
const matchesCounty = (profile: BusinessProfile) =>
  evaluate(profile).items.filter(
    (i) =>
      i.ruleId === "local.seeded-county" &&
      /short-term rental|lodging tax|tourism assessment/.test(i.title.toLowerCase()),
  );

describe("Unincorporated California county lodging pathways", () => {
  it.each(fixtures)(
    "emits only supported local lodging steps for %s (%s)",
    (city, county, texts, hotelCount) => {
      const p: BusinessProfile = {
        state: "CA",
        entityType: "llc",
        county,
        city,
        inUnincorporatedArea: true,
        activities: ["short-term-rental"],
      };
      const items = matchesCounty(p);
      expect(items).toHaveLength(texts.length);
      for (const text of texts) {
        expect(items.some((i) => i.description.includes(text))).toBe(true);
      }
      expect(items.every((i) => localizeText(i.description, es) !== i.description)).toBe(true);
      expect(matchesCounty({ ...p, naics: "721110", activities: ["lodging"] })).toHaveLength(hotelCount);
      expect(matchesCounty({ ...p, inUnincorporatedArea: false })).toEqual([]);
      const { events } = buildCalendar(p, { from: "2026-12-14", to: "2027-12-14" });
      expect(events.some((e) => items.some((i) => i.id === e.itemId))).toBe(false);
    },
  );
});
