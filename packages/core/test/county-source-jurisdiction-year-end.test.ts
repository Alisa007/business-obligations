import { expect, it } from "vitest";
import { buildCalendar, evaluate, findCounty, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { COUNTY_JURISDICTIONS } from "../src/data";

const routes = [
  [
    "TX",
    "Anderson",
    "Palestine",
    "Bell",
    "bellcad.org",
    "https://comptroller.texas.gov/taxes/property-tax/forms/",
    "2027-04-15",
  ],
  [
    "UT",
    "Beaver",
    "Beaver",
    "Davis",
    "daviscountyutah.gov",
    "https://files.tax.utah.gov/tax/forms/pubs/pub-20.pdf",
    "2027-05-15",
  ],
  [
    "OR",
    "Baker",
    "Baker City",
    "Clackamas",
    "clackamas.us",
    "https://www.oregon.gov/dor/programs/property/pages/personal-property.aspx",
    "2027-03-15",
  ],
  [
    "NV",
    "Carson City (city)",
    "Carson City",
    "Clark",
    "clarkcountynv.gov",
    "https://www.leg.state.nv.us/NRS/NRS-361.html#NRS361Sec265",
    "2027-07-31",
  ],
  [
    "NC",
    "Alamance",
    "Burlington",
    "Buncombe",
    "buncombenc.gov",
    "https://www.ncdor.gov/taxes-forms/property-tax/listing-requirements",
    "2027-01-31",
  ],
  [
    "GA",
    "Appling",
    "Baxley",
    "Chatham",
    "boa.chathamcountyga.gov",
    "https://dor.georgia.gov/property-tax-returns-and-payment",
    "2027-04-01",
  ],
  [
    "WY",
    "Albany",
    "Laramie",
    "Laramie",
    "laramiecountywy.gov",
    "https://wyo-prop-div.wyo.gov/commercial-industrial",
    "2027-03-01",
  ],
] as const;

it.each(routes)(
  "routes %s nonlocal assessor sources to the state authority",
  (state, county, city, original, old, url, date) => {
    const p: BusinessProfile = { state, county, city, entityType: "llc", isFormed: true, naics: "541611" };
    const r = evaluate(p, { asOf: "2026-12-31" });
    const item = r.items.find(
      (i) => i.jurisdiction === "county" && i.title.toLowerCase().includes("business personal property"),
    );
    expect(item?.url).toContain(url);
    expect(item?.url?.some((u) => u.includes(old))).toBe(false);
    const tr = localize(r, es).items.find((i) => i.id === item?.id);
    expect(tr?.url).toContain(url);
    expect(tr?.description).not.toBe(item?.description);
    const events = buildCalendar(p, { from: "2026-12-31", to: "2027-08-01" }).events.filter(
      (e) => e.itemId === item?.id,
    );
    expect(events.map((e) => e.date)).toContain(date);
    expect(toICS(events)).toContain("DTSTART;VALUE=DATE:" + date.replaceAll("-", ""));
    const originalItem = findCounty(state, original)?.items.find((i) =>
      i.id.includes("business-personal-property"),
    );
    expect(originalItem?.url?.some((u) => u.includes(old))).toBe(true);
    for (const c of COUNTY_JURISDICTIONS.filter((c) => c.state === state && c.county !== original)) {
      for (const i of c.items.filter((i) => i.id.includes("business-personal-property"))) {
        expect(
          i.url?.some((u) => u.includes(old)),
          c.county,
        ).toBe(false);
      }
    }
  },
);
it("does not impose Kentucky payroll or net-profit returns on Louisiana Pineville", () => {
  const p: BusinessProfile = {
    state: "LA",
    county: "Rapides",
    city: "Pineville",
    entityType: "llc",
    isFormed: true,
    naics: "541611",
    employeeCount: 4,
  };
  const r = evaluate(p, { asOf: "2026-12-31" });
  const item = r.items.find((i) => i.title === "Obtain the City of Pineville business license");
  expect(item?.authority).toBe("Rapides Parish Sales and Use Tax Department");
  expect(item?.description).toContain("January 1 and delinquent March 1");
  expect(item?.url).toContain("https://lataonline.org/for-taxpayers/city-to-parish-index/rapides/");
  expect(localize(r, es).items.find((i) => i.id === item?.id)?.description).toContain(
    "1 de enero y entran en mora el 1 de marzo",
  );
  expect(
    r.items.some(
      (i) =>
        i.title.includes("Pineville employee license fee") ||
        i.title.includes("Pineville annual net-profit return") ||
        i.url?.some((u) => u.includes("thecityofpineville.com")),
    ),
  ).toBe(false);
  expect(
    !buildCalendar(p, { from: "2026-12-31", to: "2027-12-31" }).events.some(
      (e) =>
        e.title.includes("Pineville employee license fee") ||
        e.title.includes("Pineville annual net-profit return"),
    ),
  ).toBe(true);
  expect(evaluate({ ...p, city: "Alexandria" }).items.some((i) => i.title === item?.title)).toBe(false);
});
it("uses the current Calhoun FL county form and Caddo Parish application", () => {
  const cal: BusinessProfile = {
    state: "FL",
    county: "Calhoun",
    city: "Blountstown",
    entityType: "llc",
    isFormed: true,
    naics: "541611",
  };
  const a = evaluate(cal, { asOf: "2026-12-31" });
  const i = a.items.find(
    (i) => i.jurisdiction === "county" && i.title.toLowerCase().includes("business personal property"),
  );
  expect(i?.url).toContain("https://calhounpa.net/downloadable-forms/");
  expect(localize(a, es).items.find((x) => x.id === i?.id)?.description).toContain(
    "página oficial de formularios",
  );
  const caddo = findCounty("LA", "Caddo")?.items.find((x) =>
    x.id.includes("unincorporated-occupational-license"),
  );
  expect(caddo?.url).toContain(
    "https://caddo.gov/wp-content/uploads/2026/10/New-Business-License-Application.pdf",
  );
});
