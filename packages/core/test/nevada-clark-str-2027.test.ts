import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { withZip } from "../src/zip-entry";

const asOf = "2027-01-02";
const base: BusinessProfile = {
  state: "NV",
  county: "Clark",
  city: "Las Vegas",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: true,
  activities: ["short-term-rental"],
};
const str = (p: BusinessProfile) =>
  evaluate(p, { asOf }).items.filter((x) => x.url?.some((u) => u.endsWith("/ord-5427.pdf")));
const cases = [
  ["Obtain and renew", /\$45.*\$150/, /\$45.*\$150/],
  [
    "Submit a complete",
    /January 5, 2027.*not a filing deadline.*November 18, 2026/,
    /5 de enero de 2027.*no un vencimiento.*18 de noviembre de 2026/,
  ],
  ["Verify unincorporated", /1%.*1,000 feet.*2,500 feet.*10%/, /1%.*1,000 pies.*2,500 pies.*10%/],
  [
    "Check express authorization",
    /expressly permit.*silence.*Cover Sheet/,
    /autorizar expresamente.*silencio.*portada/,
  ],
  [
    "Respond to Clark County",
    /14 calendar days.*45 business days.*court review does not extend/,
    /14 días naturales.*45 días hábiles.*revisión judicial no prolonga/,
  ],
  [
    "Maintain and document",
    /\$500,000.*before operations.*before license issuance/,
    /\$500,000.*antes de operar.*antes de expedir/,
  ],
  ["Designate a responsive", /30 minutes.*24-hour.*seven days/, /30 minutos.*24 horas.*siete días/],
  [
    "Enforce Clark County",
    /one booking.*two nights.*ten guests.*10 p\.m\. to 7 a\.m\./,
    /una reserva.*dos noches.*diez huéspedes.*10 p\. m\. a 7 a\. m\./,
  ],
  [
    "Install and maintain",
    /only while rented.*60 days.*multifamily/,
    /solo durante el alquiler.*60 días.*multifamiliares/,
  ],
  [
    "Include required",
    /license numbers.*no-party warning.*booking and check-in.*repealed/,
    /números de licencia.*prohibición de fiestas.*reservar y al registrarse.*derogó/,
  ],
] as const;

describe("Clark County adopted ordinance 5427", () => {
  it.each(cases)("emits and translates each documented pathway: %s", (title, re, esre) => {
    const result = evaluate(base, { asOf });
    const item = result.items.find(
      (x) => x.title.startsWith(title) && x.url?.some((u) => u.endsWith("/ord-5427.pdf")),
    );
    expect(item?.description).toMatch(re);
    const translated = localize(result, es).items.find((x) => x.id === item?.id);
    expect(translated?.title).not.toBe(item?.title);
    expect(translated?.description).toMatch(esre);
    expect(item?.kind).toBe("prompt");
    expect(item?.nextDue).toBeUndefined();
    expect(item?.jurisdiction).toBe("county");
  });
  it("uses actual unincorporated jurisdiction rather than mailing city and no speculative calendar", () => {
    for (const activity of [
      "short-term-rental",
      "short-term-residential-rental",
      "short-term-vacation-rental",
      "vacation-rental",
    ]) {
      expect(str({ ...base, activities: [activity] })).toHaveLength(10);
    }
    for (const city of ["Las Vegas", "North Las Vegas", "Henderson", "Boulder City", "Mesquite"]) {
      expect(str({ ...base, city, inUnincorporatedArea: false })).toHaveLength(0);
      expect(str({ ...base, city, inUnincorporatedArea: undefined })).toHaveLength(0);
    }
    for (const alternate of [
      { ...base, county: "Washoe", city: "Reno" },
      { ...base, state: "CA", county: "Clark" },
      { ...base, activities: ["lodging"] },
      { ...base, activities: [] },
      { ...base, city: "Paradise", inUnincorporatedArea: undefined },
    ] as BusinessProfile[]) {
      expect(str(alternate)).toHaveLength(0);
    }
    const postal = withZip({ entityType: "llc", zip: "89119", activities: ["short-term-rental"] });
    expect(postal.county).toBe("Clark");
    expect(str(postal)).toHaveLength(0);
    expect(str({ ...postal, inUnincorporatedArea: true })).toHaveLength(10);
    const events = buildCalendar(base, { from: asOf, to: "2027-12-31" }).events;
    for (const item of str(base)) {
      expect(events.some((x) => x.title === item.title)).toBe(false);
    }
    expect(toICS(events)).not.toContain("DTSTART;VALUE=DATE:20270105");
  });
  it("keeps Nevada state tax, UI, safety and other county lodging rules independent", () => {
    const combined = {
      ...base,
      employeeCount: 11,
      activities: [
        "short-term-rental",
        "nv-commerce-tax-filer",
        "nv-ui-account-open",
        "nv-heat-nonclimate-exposed-work",
      ],
    };
    const incorporated = { ...combined, inUnincorporatedArea: false };
    const wash = { ...base, county: "Washoe", city: "Reno", activities: ["short-term-rental"] };
    expect(str(combined)).toHaveLength(10);
    expect(str(incorporated)).toHaveLength(0);
    expect(str(wash)).toHaveLength(0);
    const a = evaluate(combined, { asOf });
    const b = evaluate(incorporated, { asOf });
    for (const ruleId of ["nv.tax-checks", "nv.ui-checks", "nv.safety-checks"]) {
      const rules = a.items.filter((i) => i.ruleId === ruleId);
      expect(rules.length).toBeGreaterThan(0);
      expect(b.items.filter((i) => i.ruleId === ruleId)).toEqual(rules);
    }
    expect(evaluate(wash, { asOf }).items.filter((i) => i.title.includes("RSCVA"))).toHaveLength(10);
    expect(a.items.filter((i) => i.title.includes("RSCVA"))).toHaveLength(0);
    const events = buildCalendar(combined, { from: asOf, to: "2027-12-31" }).events;
    expect(events.filter((e) => e.itemId.startsWith("nv.tax-checks:")).map((e) => e.date)).toEqual([
      "2027-08-16",
    ]);
    expect(events.some((e) => e.url?.some((u) => u.endsWith("/ord-5427.pdf")))).toBe(false);
  });
  it("keeps first-year fee and statutory penalty detail bilingual without a guessed fixed fee", () => {
    const result = evaluate(base, { asOf });
    const item = result.items.find((x) =>
      x.title.startsWith("Obtain and renew the unincorporated Clark County"),
    );
    expect(item?.cost?.note).toMatch(/\$750.*\$1,500.*\$945.*\$1,695/);
    expect(item?.penalty?.note).toMatch(/\$1,000–\$10,000 per day/);
    const translated = localize(result, es).items.find((x) => x.id === item?.id);
    expect(translated?.cost?.note).toMatch(/\$750.*\$1,500.*\$945.*\$1,695/);
    expect(translated?.penalty?.note).toMatch(/por día/);
  });
});
