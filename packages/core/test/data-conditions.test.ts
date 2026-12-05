import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import {
  defaultRules,
  evaluate,
  indexCities,
  indexCounties,
  holds,
  anyHold,
  resolveProfile,
  seededCityRule,
  seededCountyRule,
  type BusinessProfile,
  validateApplicability,
} from "../src";
import { PROFILE_FIELDS } from "../src";
import localData from "../src/local";
import type { LocalItem } from "../src/data/types";
import { applicable } from "../src/rules/local";
import { EMPLOYER_ITEMS } from "../src/data/employers";
import { INDUSTRY_ITEMS } from "../src/data/industries";
import { describeSchedule, parseRRule, toRRule } from "../src/rrule";

const COUNTY_JURISDICTIONS = localData.counties;
const LOCAL_JURISDICTIONS = localData.cities;

const root = path.resolve(__dirname, "..");
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
/** A validator with the shared definitions loaded, as every schema $refs them. */
const newAjv = () => {
  const a = new Ajv2020({ allErrors: true, strict: false });
  addFormats(a);
  a.addSchema(read("schema/common.schema.json"));
  return a;
};

describe("data conditions", () => {
  it("uses profile inputs for city-specific conditions", () => {
    const base = { entityType: "llc" as const, zip: "94533", city: "Fairfield", county: "Solano" };
    const hasOccupancy = (homeBased: boolean) =>
      evaluate({ ...base, homeBased }, { asOf: "2026-10-18" }).items.some((item) =>
        item.title.includes("Fairfield certificate of occupancy"),
      );
    expect(hasOccupancy(false)).toBe(true);
    expect(hasOccupancy(true)).toBe(false);
  });

  it("applies the Idaho personal-property threshold from the profile", () => {
    const base = { entityType: "llc" as const, zip: "83702", city: "Boise", county: "Ada" };
    const hasReturn = (businessPropertyValueUsd: number) =>
      evaluate({ ...base, businessPropertyValueUsd }, { asOf: "2026-10-18" }).items.some((item) =>
        item.title.includes("Ada County business personal property return"),
      );
    expect(hasReturn(250000)).toBe(false);
    expect(hasReturn(250001)).toBe(true);
  });

  it("rejects conditions that cannot be evaluated deterministically", () => {
    expect(validateApplicability({ field: "annualPayroll", op: "in", value: ["large"] })).toMatch(
      /numeric comparison/,
    );
    expect(validateApplicability({ field: "foodService", op: ">", value: true })).toMatch(/==\/!=/);
    expect(validateApplicability({ field: "activities", op: "==", value: 1 })).toMatch(/string/);
    expect(validateApplicability({ field: "commercialVehicles", op: "==", value: "interstate" })).toMatch(
      /cannot be used/,
    );
  });

  it("rejects invalid custom conditions during evaluation", () => {
    const profile = resolveProfile({ entityType: "llc", zip: "78701", city: "Austin", county: "Travis" });
    const item = {
      id: "invalid.condition",
      title: "Invalid condition",
      category: "filing",
      authority: "Test",
      description: "Test",
      appliesTo: ["all"],
      appliesWhen: [{ field: "annualPayroll", op: "in", value: ["large"] }],
    } as never as LocalItem;
    expect(() => applicable([item], profile)).toThrow(/Invalid appliesWhen/);
  });

  it("validates conditions even when a NAICS scope would not match", () => {
    const profile = resolveProfile({ entityType: "llc", zip: "78701", city: "Austin", county: "Travis" });
    const item = {
      id: "scoped.invalid.condition",
      title: "Scoped invalid condition",
      category: "filing",
      authority: "Test",
      description: "Test",
      appliesTo: ["all"],
      naics: ["999999"],
      appliesWhen: [{ field: "annualPayroll", op: "in", value: ["large"] }],
    } as never as LocalItem;
    expect(() => applicable([item], profile)).toThrow(/Invalid appliesWhen/);
  });

  it("rejects empty alternative conditions during evaluation", () => {
    const profile = resolveProfile({ entityType: "llc", zip: "78701", city: "Austin", county: "Travis" });
    const item = {
      id: "empty.condition",
      title: "Empty condition",
      category: "filing",
      authority: "Test",
      description: "Test",
      appliesTo: ["all"],
      appliesWhenAny: [],
    } as never as LocalItem;
    expect(() => applicable([item], profile)).toThrow(/Invalid appliesWhenAny/);
  });

  it("evaluates alternative conditions as an OR", () => {
    const conditions = [
      { field: "homeBased", op: "==" as const, value: true },
      { field: "annualRevenue", op: ">=" as const, value: 2000 },
    ];
    expect(anyHold(conditions, { homeBased: false, annualRevenue: 0 } as never)).toBe(false);
    expect(anyHold(conditions, { homeBased: true, annualRevenue: 0 } as never)).toBe(true);
    expect(anyHold(conditions, { homeBased: false, annualRevenue: 2000 } as never)).toBe(true);
  });

  it("keeps rule input declarations valid and unambiguous", () => {
    for (const rule of defaultRules) {
      expect(new Set(rule.inputs).size, `${rule.id} duplicate inputs`).toBe(rule.inputs.length);
      for (const field of rule.inputs) {
        expect(PROFILE_FIELDS, `${rule.id} input ${field}`).toContain(field);
      }
    }
  });

  it("uses only deterministic profile fields and compatible operators", () => {
    const sources = [
      ...LOCAL_JURISDICTIONS.flatMap((j) => j.items),
      ...COUNTY_JURISDICTIONS.flatMap((j) => j.items),
      ...Object.values(INDUSTRY_ITEMS).flat(),
      ...Object.values(EMPLOYER_ITEMS).flat(),
    ];
    for (const item of sources) {
      for (const condition of [...(item.appliesWhen ?? []), ...(item.appliesWhenAny ?? [])]) {
        expect(validateApplicability(condition), `${item.id} appliesWhen`).toBeUndefined();
      }
    }
  });

  it("has a reachable true and false outcome for every condition", () => {
    const sources = [
      ...LOCAL_JURISDICTIONS.flatMap((j) => j.items),
      ...COUNTY_JURISDICTIONS.flatMap((j) => j.items),
      ...Object.values(INDUSTRY_ITEMS).flat(),
      ...Object.values(EMPLOYER_ITEMS).flat(),
    ];
    for (const item of sources) {
      for (const condition of [...(item.appliesWhen ?? []), ...(item.appliesWhenAny ?? [])]) {
        const value = Array.isArray(condition.value) ? condition.value[0] : condition.value;
        const baseValue =
          condition.op === ">=" || condition.op === ">"
            ? (value as number) + 1
            : condition.op === "<=" || condition.op === "<"
              ? (value as number) - 1
              : condition.op === "!="
                ? typeof value === "boolean"
                  ? !value
                  : typeof value === "number"
                    ? value + 1
                    : "__not_equal__"
                : value;
        const base = { [condition.field]: Array.isArray(condition.value) ? [baseValue] : baseValue };
        expect(holds(condition, base as never), `${item.id} true condition`).toBe(true);
        const opposite =
          condition.op === ">=" || condition.op === ">"
            ? (value as number) - 1
            : condition.op === "<=" || condition.op === "<"
              ? (value as number) + 1
              : condition.op === "!="
                ? value
                : Array.isArray(condition.value)
                  ? ["__not_in_condition__"]
                  : typeof value === "boolean"
                    ? !value
                    : typeof value === "number"
                      ? value + 1
                      : "__not_in_condition__";
        expect(holds(condition, { [condition.field]: opposite } as never), `${item.id} false condition`).toBe(
          false,
        );
      }
    }
  });

  it("declares every data condition as a rule input", () => {
    const required = (items: LocalItem[]) =>
      new Set(
        items.flatMap((item) =>
          [...(item.appliesWhen ?? []), ...(item.appliesWhenAny ?? [])].map((condition) => condition.field),
        ),
      );
    const city = defaultRules.find((rule) => rule.id === "local.seeded-city")!;
    const county = defaultRules.find((rule) => rule.id === "local.seeded-county")!;
    const industry = defaultRules.find((rule) => rule.id === "industry.naics-licences")!;
    const employer = defaultRules.find((rule) => rule.id === "state.employer-mandates")!;
    for (const field of required(LOCAL_JURISDICTIONS.flatMap((j) => j.items))) {
      expect(city.inputs, `city rule missing ${field}`).toContain(field);
    }
    for (const field of required(COUNTY_JURISDICTIONS.flatMap((j) => j.items))) {
      expect(county.inputs, `county rule missing ${field}`).toContain(field);
    }
    for (const field of required(Object.values(INDUSTRY_ITEMS).flat())) {
      expect(industry.inputs, `industry rule missing ${field}`).toContain(field);
    }
    for (const field of required(Object.values(EMPLOYER_ITEMS).flat())) {
      expect(employer.inputs, `employer rule missing ${field}`).toContain(field);
    }
  });
});

describe("seed items with appliesWhen", () => {
  const seeds = [
    {
      state: "NY",
      county: "Testland",
      status: "rules" as const,
      items: [
        {
          id: "testland.occupancy-tax",
          title: "Testland occupancy tax",
          category: "filing" as const,
          authority: "Testland Finance",
          description: "Lodging operators remit the county occupancy tax.",
          rrule: "FREQ=YEARLY;BYMONTH=1,4,7,10;BYMONTHDAY=-1",
          appliesTo: ["all" as const],
          feeDetail: { basis: "unknown" as const },
          penalty: { basis: "unknown" as const },
          appliesWhen: [{ field: "activities", op: "in" as const, value: ["lodging"] }],
        },
      ],
    },
  ];
  const base: BusinessProfile = {
    entityType: "llc",
    zip: "12401",
    city: "Kingston",
    county: "Testland",
    state: "NY",
  };
  const rules = [...defaultRules, seededCountyRule(indexCounties(seeds), "my.counties")];
  const has = (profile: BusinessProfile) =>
    evaluate(profile, { asOf: "2026-10-13", rules }).items.some((i) => i.title === "Testland occupancy tax");

  it("shows the item only when the condition holds", () => {
    expect(has(base)).toBe(false);
    expect(has({ ...base, activities: ["roofing"] })).toBe(false);
    expect(has({ ...base, activities: ["lodging"] })).toBe(true);
    expect(has({ ...base, activities: ["roofing", "lodging"] })).toBe(true);
  });
});

describe("New York county items follow their conditions", () => {
  const nassau: BusinessProfile = {
    entityType: "llc",
    zip: "11501",
    city: "Mineola",
    county: "Nassau",
    state: "NY",
    employeeCount: 40,
    annualPayroll: 3_000_000,
  };
  const titles = (p: BusinessProfile) =>
    evaluate(p, { asOf: "2026-10-15" })
      .items.filter((i) => i.jurisdiction === "county")
      .map((i) => i.title);
  const has = (p: BusinessProfile, text: RegExp) => titles(p).some((x) => text.test(x));

  it("shows the MCTMT only for employers with enough payroll in the commuter district", () => {
    expect(has(nassau, /MCTMT/)).toBe(true);
    expect(has({ ...nassau, annualPayroll: 500_000 }, /MCTMT/)).toBe(false);
    expect(has({ ...nassau, employeeCount: 0, annualPayroll: 0 }, /MCTMT/)).toBe(false);
    // Albany County is outside the district.
    expect(has({ ...nassau, zip: "12207", city: "Albany", county: "Albany" }, /MCTMT/)).toBe(false);
  });

  it("shows lodging and home improvement obligations only to those businesses", () => {
    expect(has(nassau, /home improvement/i)).toBe(false);
    expect(has(nassau, /occupancy tax/i)).toBe(false);
    expect(
      has({ ...nassau, activities: ["home_improvement"] }, /Nassau County home improvement license/),
    ).toBe(true);
    const westchester = { ...nassau, county: "Westchester", zip: "10601", city: "White Plains" };
    expect(has(westchester, /Westchester County occupancy tax/)).toBe(false);
    expect(has({ ...westchester, activities: ["lodging"] }, /Westchester County occupancy tax/)).toBe(true);
  });
});

describe("Florida county tourist development tax", () => {
  const orlando: BusinessProfile = {
    entityType: "llc",
    zip: "32801",
    city: "Orlando",
    county: "Orange",
    state: "FL",
  };
  const titles = (p: BusinessProfile) =>
    evaluate(p, { asOf: "2026-10-16" })
      .items.filter((i) => i.jurisdiction === "county")
      .map((i) => i.title);

  it("shows the county tax only to lodging businesses", () => {
    expect(titles(orlando).some((t) => t.includes("tourist development tax"))).toBe(false);
    const lodging = titles({ ...orlando, activities: ["lodging"] });
    expect(lodging).toContain("Register for the Orange County tourist development tax");
    expect(lodging).toContain("File the Orange County tourist development tax return");
  });
});

describe("bring-your-own city data", () => {
  const profile: BusinessProfile = {
    entityType: "llc",
    zip: "78701",
    city: "Smallville",
    county: "Travis",
    state: "TX",
    industry: "retail",
  };
  it("adds items for cities that are not bundled", () => {
    const seeds = [
      {
        state: "TX",
        city: "Smallville",
        counties: ["Testland"],
        status: "rules" as const,
        checkedOn: "2026-10-13",
        items: [
          {
            id: "smallville.permit",
            title: "Smallville permit",
            category: "permit" as const,
            authority: "City of Smallville",
            description: "Test.",
            frequency: "once" as const,
            appliesTo: ["all" as const],
            feeDetail: { basis: "unknown" as const },
            penalty: { basis: "unknown" as const },
          },
        ],
      },
    ];
    const base = evaluate(profile, { asOf: "2026-10-13" });
    expect(base.items.some((i) => i.title === "Smallville permit")).toBe(false);
    const rules = [...defaultRules, seededCityRule(indexCities(seeds), "my.cities")];
    const result = evaluate(profile, { asOf: "2026-10-13", rules });
    expect(result.items.some((i) => i.title === "Smallville permit")).toBe(true);
  });
});

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

describe("schedules in data files", () => {
  type Node = Record<string, unknown>;
  const nodes: [string, Node][] = [];
  const collect = (value: unknown, where: string) => {
    if (Array.isArray(value)) {
      value.forEach((v, i) => {
        collect(v, `${where}[${i}]`);
      });
    } else if (value && typeof value === "object") {
      const o = value as Node;
      if ("rrule" in o) {
        nodes.push([where, o]);
      }
      for (const [k, v] of Object.entries(o)) {
        collect(v, `${where}.${k}`);
      }
    }
  };
  for (const dir of ["states", "cities", "counties"]) {
    for (const f of fs.readdirSync(path.join(root, "data", dir))) {
      collect(read(`data/${dir}/${f}`), `${dir}/${f}`);
    }
  }

  it("has recurrence rules", () => {
    expect(nodes.length).toBeGreaterThan(300);
  });

  it("every rrule parses, and nothing repeats what it says", () => {
    for (const [where, o] of nodes) {
      const s = parseRRule(o.rrule as string, o.anchor as string | undefined);
      expect(o.frequency, `${where} frequency is derived from rrule`).toBeUndefined();
      expect(o.due, `${where} due is derived from rrule`).toBeUndefined();
      const generated = describeSchedule(s, o.opens as { month: number; day: number } | undefined);
      if (o.deadline) {
        expect(o.deadline, `${where} deadline equals the generated text`).not.toBe(generated);
        // A qualifier belongs in deadlineNote: the date is written once, in the rrule.
        // (A text that goes on to name a second date, such as another filing, is more than a qualifier.)
        const rest = generated ? (o.deadline as string).slice(generated.length) : "";
        const namesAnotherDate = new RegExp(MONTHS.join("|") + " \\d").test(rest);
        if (generated && !namesAnotherDate) {
          expect(
            (o.deadline as string).startsWith(`${generated} (`),
            `${where} deadline "${o.deadline}" repeats the generated date; use deadlineNote`,
          ).toBe(false);
        }
        expect(o.deadlineNote, `${where} has deadline and deadlineNote`).toBeUndefined();
      }
      for (const text of [o.deadline, o.deadlineNote]) {
        if (text) {
          expect(text as string, `${where} quotes a late fee; use penalty`).not.toMatch(/late fee/i);
        }
      }
      if (typeof o.deadlineNote === "string") {
        const open = (o.deadlineNote.match(/\(/g) ?? []).length;
        expect(open, `${where} deadlineNote has unbalanced parentheses: ${o.deadlineNote}`).toBe(
          (o.deadlineNote.match(/\)/g) ?? []).length,
        );
        // Restating what the item already is says nothing ("expiration", "renewal").
        expect(o.deadlineNote, `${where} note says nothing`).not.toMatch(
          /^(license |certificate )?(expiration|renewal)$/i,
        );
      }
      if (o.deadlineNote) {
        expect(generated, `${where} deadlineNote needs a rule that generates text`).toBeDefined();
        // The note may not name one of the rule's own dates.
        const dates = s.due?.type === "fixed" ? [s.due] : s.due?.type === "multi" ? s.due.dates : [];
        for (const d of dates) {
          expect(
            (o.deadlineNote as string).includes(`${MONTHS[d.month - 1]} ${d.day}`),
            `${where} deadlineNote repeats ${MONTHS[d.month - 1]} ${d.day}`,
          ).toBe(false);
        }
      }
    }
  });

  it("an explicit deadline names the month the rrule says", () => {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    for (const [where, o] of nodes) {
      const { due } = parseRRule(o.rrule as string, o.anchor as string | undefined);
      if (typeof o.deadline !== "string" || !due || due.type === "anniversary" || due.type === "relative") {
        continue;
      }
      // Text such as "15th day of the 4th month after fiscal year end" names no month.
      if (!months.some((m) => (o.deadline as string).includes(m))) {
        continue;
      }
      const dueMonths =
        due.type === "fixed" ? [due.month] : due.type === "multi" ? due.dates.map((d) => d.month) : [];
      // "Before January 1" is a December 31 deadline, so the following month counts too; a multi-month cycle
      // only has to name one of its months ("April 30 for annual filers; quarterly after each quarter").
      const named = dueMonths.some((m) =>
        [months[m - 1]!, months[m % 12]!].some((name) => (o.deadline as string).includes(name)),
      );
      expect(named, `${where}: deadline "${o.deadline}" names a due month`).toBe(true);
    }
  });

  it("round-trips through parseRRule and toRRule", () => {
    for (const [where, o] of nodes) {
      const s = parseRRule(o.rrule as string, o.anchor as string | undefined);
      const back = toRRule(s.due, s.frequency);
      expect(back, where).toEqual({ rrule: o.rrule, ...(o.anchor ? { anchor: o.anchor } : {}) });
    }
  });

  it("never reads a recurrence without a date", () => {
    // A rule gives its exact due date, or the reference it is counted from.
    for (const rule of ["FREQ=YEARLY", "FREQ=YEARLY;INTERVAL=2", "FREQ=YEARLY;INTERVAL=5", "FREQ=MONTHLY"]) {
      expect(() => parseRRule(rule), rule).toThrow();
    }
    for (const [rule, frequency] of [
      ["FREQ=YEARLY", "annual"],
      ["FREQ=YEARLY;INTERVAL=2", "biennial"],
      ["FREQ=YEARLY;INTERVAL=5", "every_five_years"],
    ] as const) {
      const s = parseRRule(rule, "license_issued");
      expect(s, rule).toEqual({ due: { type: "relative", from: "license_issued" }, frequency });
      expect(toRRule(s.due, s.frequency), rule).toEqual({ rrule: rule, anchor: "license_issued" });
    }
    // The anniversary of formation is named, so a bare rule cannot be mistaken for it.
    expect(parseRRule("FREQ=YEARLY", "formation").due).toEqual({ type: "anniversary", point: "date" });
    expect(() => parseRRule("FREQ=YEARLY;BYMONTHDAY=1", "formation_quarter")).toThrow();
    expect(() => parseRRule("FREQ=MONTHLY", "formation")).toThrow();
  });

  it("reads twice-yearly and quarter-of-formation schedules", () => {
    const twice = parseRRule("FREQ=YEARLY;BYMONTH=1,7;BYMONTHDAY=-1");
    expect(twice).toEqual({
      frequency: "semiannual",
      due: {
        type: "multi",
        dates: [
          { month: 1, day: 31 },
          { month: 7, day: 31 },
        ],
      },
    });
    expect(toRRule(twice.due, twice.frequency)).toEqual({ rrule: "FREQ=YEARLY;BYMONTH=1,7;BYMONTHDAY=-1" });
    const rule = "FREQ=YEARLY;BYMONTH=3,6,9,12;BYMONTHDAY=-1";
    const q = parseRRule(rule, "formation_quarter");
    expect(q.frequency).toBe("annual");
    expect(q.due).toMatchObject({ type: "multi", quarterOf: "formation" });
    expect(toRRule(q.due, q.frequency)).toEqual({ rrule: rule, anchor: "formation_quarter" });
    // Without the anchor the same months are a quarterly cycle.
    expect(parseRRule(rule).frequency).toBe("quarterly");
    expect(() => parseRRule("FREQ=YEARLY;BYMONTH=1,4,7,10;BYMONTHDAY=-1", "formation_quarter")).toThrow();
    expect(() => parseRRule("FREQ=YEARLY;BYMONTH=1,7;BYMONTHDAY=-1", "formation_quarter")).toThrow();
    expect(() => parseRRule("FREQ=YEARLY;BYMONTH=1,7;BYMONTHDAY=-1", "formation")).toThrow();
  });

  it("rejects unsupported rules", () => {
    for (const bad of [
      "FREQ=DAILY",
      "FREQ=MONTHLY;INTERVAL=2",
      "FREQ=MONTHLY;BYMONTHDAY=1",
      "FREQ=YEARLY;BYDAY=MO",
      "FREQ=YEARLY;BYMONTH=13;BYMONTHDAY=1",
      "FREQ=YEARLY;BYMONTH=5",
      "FREQ=YEARLY;INTERVAL=4;BYMONTH=5;BYMONTHDAY=1",
      "FREQ=YEARLY",
      "FREQ=YEARLY;BYMONTH=1,4,7,10",
      "FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=15;BYMONTH=6",
    ]) {
      expect(() => parseRRule(bad), bad).toThrow();
    }
  });
});

describe("schema reuse", () => {
  const patterns = (n: unknown): string[] =>
    !n || typeof n !== "object"
      ? []
      : Object.entries(n).flatMap(([k, v]) => (k === "pattern" && typeof v === "string" ? [v] : patterns(v)));

  it("writes dates, https URLs, state codes and rrules once, in common.schema.json", () => {
    const shared = [/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$/, /^\^https:\/\/$/, /^\^\[A-Z\]\{2\}\$$/, /^\^FREQ=/];
    const files = fs.readdirSync(path.join(root, "schema")).filter((f) => f !== "common.schema.json");
    for (const f of files) {
      for (const p of patterns(read(`schema/${f}`))) {
        for (const re of shared) {
          expect(p, `${f} repeats a shared pattern`).not.toMatch(re);
        }
      }
    }
  });
});

describe("sourceUrl as a list", () => {
  it("accepts a non-empty list of https URLs", () => {
    const local = newAjv();
    local.addSchema(read("schema/local-item.schema.json"));
    const city = local.compile(read("schema/cities.schema.json"));
    const none = (sourceUrl: unknown) => [
      {
        city: "Olathe",
        status: "none",
        sourceUrl,
        note: "The city does not require a general business license.",
        counties: ["Johnson"],
        items: [],
        checkedOn: "2026-01-01",
      },
    ];
    expect(city(none("https://a.example/page"))).toBe(false);
    expect(city(none(["https://a.example/page", "https://b.example/page"]))).toBe(true);
    expect(city(none("https://a.example"))).toBe(false);
    expect(city(none([]))).toBe(false);
    expect(city(none(["http://a.example"]))).toBe(false);
  });
});
