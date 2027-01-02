import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const spark: BusinessProfile = {
  state: "NV",
  county: "Washoe",
  city: "Sparks",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const uninc: BusinessProfile = { ...spark, inUnincorporatedArea: true };
const carson: BusinessProfile = { ...spark, county: "Carson City (city)", city: "Carson City" };
const rent: BusinessProfile = { ...uninc, activities: ["residential-rental"] };
const carsonRent: BusinessProfile = { ...carson, activities: ["residential-rental"] };
const titles = [
  "Review applicable local licenses and permits in Sparks",
  "Prepare Sparks license application documents and approvals",
  "Provide the prior Reno or Washoe license when applying to work in Sparks",
  "Review applicable local licenses and permits in Carson",
  "Check Carson City residential rental license applicability",
  "Check the unincorporated Washoe County business license",
  "Prepare the Washoe County business license application and D-25 affirmation",
  "Calculate the Washoe County annual business license fee",
  "Check the Washoe County property rental license and special fee",
  "Renew the Washoe County business license before expiration",
] as const;
const checks = [
  [
    0,
    spark,
    "more than ten separate residential units",
    "más de diez unidades residenciales separadas",
    "business_license_process_requirements",
  ],
  [1, spark, "even with no employees", "aun sin empleados", "business_license_process_requirements"],
  [
    2,
    spark,
    "valid license from that home jurisdiction",
    "licencia vigente de esa jurisdicción de origen",
    "business_license_process_requirements",
  ],
  [3, carson, "$63.85 per year", "$63.85 anuales", "91488"],
  [
    4,
    carsonRent,
    "three or fewer residential units",
    "tres o menos unidades residenciales",
    "business-license",
  ],
  [5, uninc, "end of the anniversary month", "final del mes aniversario", "bl_chapter_25.pdf"],
  [6, uninc, "(D-25) even without employees", "(D-25) aun sin empleados", "bl_chapter_25.pdf"],
  [7, uninc, "$602.75", "$602.75", "bl_master_license_fee_schedule.pdf"],
  [8, rent, "exactly $100,000 or more", "exactamente $100,000 o más", "bl_chapter_25.pdf"],
  [9, uninc, "25% for receipt on days 31–60", "25% si se recibe en días 31–60", "bl_chapter_25.pdf"],
] as const;
const evaluation = (p: BusinessProfile) => evaluate(p, { asOf: "2027-01-02" });
const targeted = (p: BusinessProfile) =>
  evaluation(p)
    .items.map((i) => i.title)
    .filter((t) => titles.includes(t as (typeof titles)[number]));
it.each(checks)("matches current sourced root %i in both languages", (n, p, en, sp, source) => {
  const result = evaluation(p);
  const item = result.items.find((i) => i.title === titles[n]);
  const translated = localize(result, es).items.find((i) => i.id === item?.id);
  expect(item).toBeDefined();
  expect([item?.description, item?.cost.note, item?.penalty?.note].join(" ")).toContain(en);
  expect([translated?.description, translated?.cost.note, translated?.penalty?.note].join(" ")).toContain(sp);
  expect(item?.url?.some((u) => u.includes(source))).toBe(true);
});
it("separates municipal, unincorporated, unknown postal, and actual cross-boundary activity", () => {
  expect(targeted(spark)).toEqual(expect.arrayContaining(titles.slice(0, 3)));
  expect(targeted(spark)).toHaveLength(3);
  expect(targeted(uninc)).toEqual(expect.arrayContaining([titles[5], titles[6], titles[7], titles[9]]));
  expect(targeted(uninc)).toHaveLength(4);
  expect(targeted({ ...uninc, activities: ["sparks-city-worksite"] })).toHaveLength(7);
  expect(targeted({ ...spark, city: "Reno" })).toEqual([]);
  expect(targeted({ ...spark, city: "Reno", activities: ["unincorporated-washoe-site"] })).toHaveLength(4);
  expect(targeted({ ...spark, city: "Sampletown", inUnincorporatedArea: undefined })).toEqual([]);
  expect(targeted({ ...spark, county: "Clark" })).toEqual([]);
  expect(targeted(carson)).toEqual([titles[3]]);
  expect(targeted(carsonRent)).toEqual(expect.arrayContaining([titles[3], titles[4]]));
  expect(targeted({ ...carson, county: "Douglas" })).toEqual([]);
  expect(targeted(rent)).toHaveLength(5);
  for (const p of [spark, uninc, carson]) {
    expect(evaluation(p).items.some((i) => i.id.startsWith("local.business-license:"))).toBe(false);
  }
  expect(targeted({ ...spark, inUnincorporatedArea: undefined })).toHaveLength(3); // only conditional city checks, no county obligation
  expect(
    evaluation({ ...spark, inUnincorporatedArea: undefined })
      .items.filter((i) => titles.slice(0, 3).includes(i.title as (typeof titles)[number]))
      .every((i) => i.kind === "prompt"),
  ).toBe(true);
});
it("doesn't manufacture a calendar date, license grace period, or unsupported Sparks fee", () => {
  for (const p of [
    spark,
    uninc,
    carson,
    carsonRent,
    rent,
    { ...uninc, activities: ["sparks-city-worksite"] as BusinessProfile["activities"] },
  ]) {
    const { events } = buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" });
    expect(events.some((e) => titles.includes(e.title as (typeof titles)[number]))).toBe(false);
    expect(toICS(events)).not.toContain("Washoe County business license");
  }
  const sparks = evaluation(spark).items.find((i) => i.title === titles[0]);
  expect(sparks?.cost.note).not.toMatch(/\$80|\$25|\$4 tech/);
  const penalty = evaluation(uninc).items.find((i) => i.title === titles[9]);
  expect(penalty?.description).toContain("no permission to continue operations");
  expect(penalty?.description).toContain("15 days from its mailing");
});

it("does not confuse the residential STR permit with ordinary Washoe business licensing", () => {
  const p = { ...uninc, activities: ["short-term-rental"] } as BusinessProfile;
  const result = evaluation(p);
  const translated = localize(result, es);
  const conditional = result.items.filter((i) =>
    titles.slice(5).includes(i.title as (typeof titles)[number]),
  );
  expect(conditional).toHaveLength(5);
  for (const i of conditional) {
    expect(i.kind).toBe("prompt");
    expect(i.description).toMatch(/residential (STR|short-term rental)/i);
    expect(i.url?.some((u) => u.includes("short_term_rentals/FAQ.php"))).toBe(true);
    expect(translated.items.find((x) => x.id === i.id)?.description).toMatch(
      /STR residencial|alquiler temporal residencial/i,
    );
  }
  expect(conditional.find((i) => i.title === titles[5])?.description).toContain(
    "not an ordinary business license",
  );
  expect(conditional.find((i) => i.title === titles[7])?.cost.note).toContain("not residential STR permit");
  expect(
    result.items.filter((i) => i.authority === "Reno-Sparks Convention & Visitors Authority (RSCVA)"),
  ).toHaveLength(10);
});
