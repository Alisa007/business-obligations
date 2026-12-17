import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  isFormed: true,
  entityType: "llc",
  employeeCount: 30,
};
const asOf = "2027-01-01";

it.each([
  [{}, /File wage reports and pay unemployment insurance contributions/, "2.4¢"],
  [{}, /Paid Leave Oregon contributions/, "$192,300"],
  [{}, /Preschool for All tax/, "January 1, 2028"],
  [{}, /Portland and Multnomah County business income taxes/, "$75,000 in 2026"],
  [{ activities: ["public-works"] }, /Oregon state contract tax compliance/, "at least 20%"],
  [{ naics: "484121" }, /Oregon weight-mile tax/, "July 1, 2027"],
  [{ entityType: "s_corp" }, /optional pass-through tax/, "January 1, 2028"],
  [{ state: "WA", county: "Snohomish", city: "Everett" }, /Everett business and occupation tax/, "$250,000"],
  [
    { state: "WA", county: "King", city: "Seattle", naics: "812930" },
    /Seattle commercial parking tax/,
    "17%",
  ],
  [{ state: "WA", county: "Pierce", city: "Tacoma" }, /Tacoma general business license/, "$10 million"],
] as const satisfies readonly (readonly [Partial<BusinessProfile>, RegExp, string])[])(
  "evaluates the source-backed %s rule %s",
  (overrides, title, detail) => {
    const p: BusinessProfile = { ...base, ...overrides };
    const plan = evaluate(p, { asOf });
    const matching = plan.items.find(
      (i) => title.test(i.title) && (i.description.includes(detail) || i.cost?.note?.includes(detail)),
    );
    if (!matching) {
      throw new Error(`Missing verified item: ${String(title)}`);
    }
    expect(matching.url?.length).toBeGreaterThan(0);
    const text = matching.description.includes(detail) ? matching.description : (matching.cost?.note ?? "");
    expect(text).toContain(detail);
    expect(localizeText(text, es)).not.toBe(text);
    if (/optional|weight-mile|parking/.test(String(title))) {
      expect(
        buildCalendar(p, { from: asOf, to: "2028-12-31" }).events.some((e) => e.itemId === matching?.id),
      ).toBe(false);
    }
  },
);

it("applies the Oregon UI schedule at the new year without overwriting 2026 rates", () => {
  const ui = (at: string) =>
    evaluate(base, { asOf: at }).items.find((i) => i.title.includes("pay unemployment insurance"));
  expect(ui("2026-12-31")?.description).toContain("$56,700");
  const next = ui("2027-01-01");
  expect(next?.description).toContain("$58,600");
  expect(next?.cost).toMatchObject({ rate: 2.1, base: 58600 });
});
