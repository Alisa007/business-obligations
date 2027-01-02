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
  inUnincorporatedArea: false,
};
const cases = [
  [
    "Las Vegas",
    "Clark",
    "Obtain City of Las Vegas business license",
    /semiannually.*Fixed fees.*first day/,
    /semestralmente.*tarifas fijas.*primer día/,
    /greater of \$100/,
    /mayor de \$100/,
    /6\.02\.170/,
  ],
  [
    "Henderson",
    "Clark",
    "Obtain and renew a City of Henderson business license",
    /semiannual.*first day of the following month.*last day/,
    /semestral.*primer día del mes siguiente.*último día/,
    /\$25.*\$35.*0\.00056.*five months/,
    /\$25.*\$35.*0\.00056.*cinco meses/,
    /ordinanceDownload/,
  ],
  [
    "North Las Vegas",
    "Clark",
    "Obtain and renew a North Las Vegas business license",
    /semiannually.*July 31 and January 31.*next workday/,
    /semestralmente.*31 de julio y el 31 de enero.*siguiente día hábil/,
    /\$25.*\$30.*0\.0005555/,
    /\$25.*\$30.*0\.0005555/,
    /5\.02\.080/,
  ],
  [
    "Reno",
    "Washoe",
    "Obtain and renew a City of Reno business license",
    /first day of the month business commences.*not the day.*calendar quarters/,
    /primer día del mes en que comienza.*no desde el día.*trimestres naturales/,
    /\$70.*\$150.*0\.00085.*\$4,315.*0\.00065.*\$25.*\$40/,
    /\$70.*\$150.*0\.00085.*\$4,315.*0\.00065.*\$25.*\$40/,
    /BusinessLicenseFeeSchedule/,
  ],
] as const;
const find = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("Nevada municipal license dates and fees", () => {
  it.each(cases)(
    "corrects %s license and bilingual fee without guessing a date",
    (city, county, title, desc, esdesc, fee, esfee, source) => {
      const p = { ...base, city, county };
      const result = evaluate(p, { asOf });
      const item = result.items.find((i) => i.title === title);
      expect(item?.description).toMatch(desc);
      expect(item?.cost?.note).toMatch(fee);
      expect(item?.url?.some((u) => source.test(u))).toBe(true);
      expect(item?.nextDue).toBeUndefined();
      expect(item?.recurrence).toBeUndefined();
      expect(item?.frequency).toBe("ongoing");
      const translated = localize(result, es).items.find((i) => i.id === item?.id);
      expect(translated?.description).toMatch(esdesc);
      expect(translated?.cost?.note).toMatch(esfee);
      expect(result.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
      const calendar = buildCalendar(p, { from: asOf, to: "2027-12-31" });
      expect(calendar.events.some((e) => e.title === title)).toBe(false);
      expect(toICS(calendar.events)).not.toContain(title);
      const outside = evaluate({ ...p, inUnincorporatedArea: true }, { asOf });
      expect(outside.items.some((i) => i.title === title)).toBe(false);
      const local = outside.items.find((i) => i.ruleId === "local.business-license");
      if (city === "Reno") {
        // The separately verified Washoe license already replaces the generic card.
        expect(local).toBeUndefined();
        const countyLicense = outside.items.find(
          (i) => i.title === "Check the unincorporated Washoe County business license",
        );
        expect(countyLicense?.jurisdiction).toBe("county");
        expect(countyLicense?.nextDue).toBeUndefined();
      } else {
        expect(local?.jurisdiction).toBe("county");
        expect(local?.frequency).toBe("ongoing");
        expect(local?.nextDue).toBeUndefined();
      }
    },
  );
  it("keeps each jurisdiction distinct including ZIP and removes the false generic anniversary", () => {
    const zip = withZip({ entityType: "llc", zip: "89119", inUnincorporatedArea: true });
    const result = evaluate(zip, { asOf });
    expect(result.items.some((x) => x.title === "Obtain City of Las Vegas business license")).toBe(false);
    expect(result.items.find((x) => x.ruleId === "local.business-license")?.jurisdiction).toBe("county");
    const uncertain = evaluate({ ...zip, inUnincorporatedArea: undefined }, { asOf });
    const postalLicense = uncertain.items.find(
      (x) => x.title === "Obtain City of Las Vegas business license",
    );
    expect(postalLicense?.kind).toBe("prompt");
    expect(postalLicense?.verificationLevel).toBe("page_only");
    expect(postalLicense?.nextDue).toBeUndefined();
    const municipal = evaluate({ ...zip, inUnincorporatedArea: false }, { asOf });
    expect(
      municipal.items.find((x) => x.title === "Obtain City of Las Vegas business license")?.kind,
    ).toBeUndefined();

    const unknown = evaluate(
      { ...base, city: "Sampletown", county: "Sample County", inUnincorporatedArea: undefined },
      { asOf },
    );
    expect(unknown.items.find((x) => x.ruleId === "local.business-license")?.frequency).toBe("ongoing");
    expect(unknown.items.find((x) => x.ruleId === "local.business-license")?.recurrence).toBeUndefined();
  });
  it("preserves verified county-specific licenses and lodging rules, not municipal postal labels", () => {
    const clark = {
      ...base,
      inUnincorporatedArea: true,
      activities: ["short-term-rental"],
    };
    const clarkResult = evaluate(clark, { asOf });
    expect(clarkResult.items.filter((i) => i.url?.some((u) => u.endsWith("/ord-5427.pdf")))).toHaveLength(10);
    expect(clarkResult.items.some((i) => i.title === cases[0][2])).toBe(false);
    const renoOutside = { ...base, city: "Reno", county: "Washoe", inUnincorporatedArea: true };
    const ordinary = evaluate(renoOutside, { asOf });
    expect(
      ordinary.items.some((i) => i.title === "Check the unincorporated Washoe County business license"),
    ).toBe(true);
    expect(ordinary.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    const str = evaluate({ ...renoOutside, activities: ["short-term-rental"] }, { asOf });
    expect(str.items.filter((i) => i.title.includes("RSCVA"))).toHaveLength(10);
    const separate = str.items.find(
      (i) => i.title === "Check the unincorporated Washoe County business license",
    );
    expect(separate?.kind).toBe("prompt");
    expect(separate?.description).toContain("not an ordinary business license");
    expect(str.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    expect(str.items.some((i) => i.title === cases[3][2])).toBe(false);
  });
  it("retains the countywide Clark DBA filing when an unincorporated parcel loses its false city license", () => {
    const before = evaluate({ ...base, usesTradeName: true }, { asOf });
    const outside = evaluate({ ...base, usesTradeName: true, inUnincorporatedArea: true }, { asOf });
    const title = "File fictitious firm name with the Clark County Clerk";
    const city = before.items.find((i) => i.title === title);
    const county = outside.items.find((i) => i.title === title);
    expect(county?.authority).toBe("Clark County Clerk");
    expect(county?.description).toBe(city?.description);
    expect(county?.url).toEqual(city?.url);
    expect(county?.cost).toEqual(city?.cost);
    expect(county?.frequency).toBe("every_five_years");
    expect(county?.due).toEqual(city?.due);
    expect(county?.nextDue).toBe(city?.nextDue);
    expect(outside.items.some((i) => i.title === cases[0][2])).toBe(false);
  });
  it("distinguishes North Las Vegas delinquency from Las Vegas close timing and Henderson no grace", () => {
    const n = find({ ...base, city: "North Las Vegas" }, cases[2][2]);
    expect(n?.penalty?.note).toMatch(/15 days.*15%.*before 5 p\.m\..*30 days.*60 days.*six months.*\$50/);
    const v = find(base, cases[0][2]);
    expect(v?.penalty?.note).toMatch(/15%.*15 days.*midnight.*60 days.*\$50/);
    const h = find({ ...base, city: "Henderson" }, cases[1][2]);
    expect(h?.penalty).toMatchObject({ basis: "percent", rate: 10 });
    expect(h?.description).toMatch(/postmark alone is insufficient/);
    for (const p of [base, { ...base, city: "North Las Vegas" }]) {
      const result = evaluate(p, { asOf });
      const note = localize(result, es).items.find(
        (i) => i.title.includes("licencia") && i.penalty?.note?.includes("15%"),
      )?.penalty?.note;
      expect(note).toMatch(/15%.*60 días.*\$50/);
    }
  });
  it("states separate Las Vegas processing without assigning the charge to other cities", () => {
    const title = "Budget the Las Vegas business license processing fee";
    expect(find(base, title)?.description).toMatch(/nonrefundable \$50.*in addition.*categories/);
    expect(find({ ...base, city: "Henderson" }, title)).toBeUndefined();
    expect(find({ ...base, inUnincorporatedArea: true }, title)).toBeUndefined();
  });
  it("limits the industrial fee to a potential eligible Reno use and preserves the conditional acquisition route", () => {
    const reno = { ...base, city: "Reno", county: "Washoe" };
    const title = "Calculate the Reno distribution, manufacturing or warehouse license fee";
    expect(find(reno, title)).toBeUndefined();
    for (const p of [
      { ...reno, naics: "493110" },
      { ...reno, activities: ["industrial-manufacturing"] },
      { ...reno, naics: "311111" },
    ]) {
      const item = find(p, title);
      expect(item?.description).toMatch(/higher.*interior square-footage.*lease area.*branches/);
      expect(item?.cost?.note).toMatch(/\$0\.10.*\$70.*\$0\.03 \+ \$8,950/);
      expect(item?.kind).toBe("prompt");
      expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.title === title)).toBe(
        false,
      );
    }
    expect(find({ ...reno, naics: "493110", inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(find({ ...base, naics: "493110" }, title)).toBeUndefined();
    const title2 = "Check Reno licensing when buying an existing business";
    expect(find(reno, title2)?.description).toMatch(/not transferable.*only if.*all fees.*first 60 days/);
    expect(find({ ...reno, inUnincorporatedArea: true }, title2)).toBeUndefined();
    const r = evaluate({ ...reno, naics: "493110" }, { asOf });
    const t = localize(r, es);
    const item = r.items.find((i) => i.title === title);
    expect(t.items.find((i) => i.id === item?.id)?.description).toMatch(
      /mayor.*pies cuadrados.*contrato.*sucursales/,
    );
    const item2 = r.items.find((i) => i.title === title2);
    expect(t.items.find((i) => i.id === item2?.id)?.description).toMatch(
      /no son transferibles.*solo si.*60 días/,
    );
  });
});
