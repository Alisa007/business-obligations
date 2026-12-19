import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p = (city: string, patch: Partial<BusinessProfile> = {}): BusinessProfile => ({
  city,
  county: "San Diego",
  state: "CA",
  isFormed: true,
  entityType: "llc",
  homeBased: false,
  inUnincorporatedArea: false,
  ...patch,
});

const cases = [
  ["Poway", "Check the Poway business license rules", false, "fee", "$363", "$363", "Master-Fee-Schedule"],
  [
    "Poway",
    "Check the Poway business license rules",
    false,
    "fee",
    "$30 SB 205",
    "$30 por trámite de SB 205",
    "Master-Fee-Schedule",
  ],
  [
    "Poway",
    "Renew the Poway business certificate through city online services",
    false,
    "fee",
    "Plus $4 state fee",
    "Más $4 de tarifa estatal",
    "Master-Fee-Schedule",
  ],
  [
    "Poway",
    "Obtain and renew a Poway home occupation permit",
    true,
    "description",
    "instead of a business certificate",
    "en lugar del certificado",
    "faq?cat=21",
  ],
  [
    "Poway",
    "Obtain and renew a Poway home occupation permit",
    true,
    "description",
    "every two years",
    "cada dos años",
    "faq?cat=21",
  ],
  [
    "Carlsbad",
    "Apply for a Carlsbad business license",
    false,
    "description",
    "invoice when received",
    "factura inicial al recibirla",
    "/business-licenses/q-a",
  ],
  [
    "Carlsbad",
    "Renew Carlsbad business license",
    false,
    "description",
    "seller must notify",
    "vendedor debe avisar",
    "/business-licenses/q-a",
  ],
  [
    "Carlsbad",
    "Renew Carlsbad business license",
    false,
    "fee",
    "$4 state fee",
    "cargo estatal de $4",
    "/business-licenses/licensing-tips",
  ],
  [
    "Escondido",
    "Renew Escondido business license",
    false,
    "description",
    "$20 address-change fee",
    "$20 por cambiar",
    "/1134/Business-License",
  ],
  [
    "Escondido",
    "Obtain an Escondido tobacco retail license",
    false,
    "description",
    "each tobacco-selling location",
    "cada local que venda tabaco",
    "Ordinance-Number-2020-29-R",
  ],
] as const;

it.each(cases)(
  "shows the verified %s %s rule (%s %s %s)",
  (city, title, homeBased, field, expected, spanish, source) => {
    const profile = p(city, {
      homeBased,
      ...(title === "Obtain an Escondido tobacco retail license" ? { activities: ["tobacco-retail"] } : {}),
    });
    const result = evaluate(profile);
    const index = result.items.findIndex((x) => x.title === title);
    const item = result.items[index];
    const localized = localize(result, es).items[index];
    expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
    expect(field === "fee" ? item?.cost.note : item?.description).toContain(expected);
    expect(field === "fee" ? localized?.cost.note : localized?.description).toContain(spanish);
    if (title === "Renew the Poway business certificate through city online services") {
      expect(item?.cost.min).toBe(94);
    }
    if (title === "Obtain an Escondido tobacco retail license") {
      expect(item?.cost.amount).toBe(88);
    }
  },
);

it("distinguishes a Poway home-only business, a home-based contractor and an undated permit", () => {
  const profile = p("Poway", { homeBased: true, naics: "541511" });
  const ids = evaluate(profile).items.map((x) => x.title);
  expect(ids).toContain("Obtain and renew a Poway home occupation permit");
  expect(ids).not.toContain("Check the Poway business license rules");
  expect(ids).not.toContain("Renew the Poway business certificate through city online services");
  expect(evaluate({ ...profile, naics: "238220" }).items.map((x) => x.title)).toContain(
    "Check the Poway business license rules",
  );
  const calendar = buildCalendar(profile, { from: "2027-01-01", to: "2028-12-31" });
  expect(calendar.events.some((x) => x.title === "Obtain and renew a Poway home occupation permit")).toBe(
    false,
  );
  expect(toICS(calendar.events)).not.toContain("SUMMARY:Obtain and renew a Poway home occupation permit");
});

it("does not apply the Escondido tobacco license to an ordinary retailer or outside the city", () => {
  for (const profile of [
    p("Escondido", { naics: "445110" }),
    p("Escondido", { activities: ["tobacco-retail"], inUnincorporatedArea: true }),
  ]) {
    expect(
      evaluate(profile).items.some((x) => x.title === "Obtain an Escondido tobacco retail license"),
    ).toBe(false);
  }
});
