import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
const rows: {
  place: string;
  category: string;
  type: string;
  title: string;
  url: string;
  profile: Partial<BusinessProfile>;
}[] = [
  {
    place: "San Bernardino County",
    category: "license",
    type: "business_license",
    title: "Obtain the county Hotel/Motel Business License for an unincorporated site",
    url: "https://wp.sbcounty.gov/ezop/permits/hotel-motel-business-license-application/",
    profile: {
      naics: "721110",
    },
  },
  {
    place: "San Bernardino County",
    category: "license",
    type: "business_license",
    title: "Check the county Rental Dwelling Unit License for stays of 30 days or more",
    url: "https://wp.sbcounty.gov/ezop/permits/rental-dwelling-unit-license-application/",
    profile: {
      naics: "531110",
    },
  },
  {
    place: "San Bernardino County",
    category: "permit",
    type: "zoning",
    title: "Check the county short-term rental permit for mountain and desert dwellings",
    url: "https://str.sbcounty.gov/getting-started/",
    profile: {
      activities: ["short-term-rental"],
    },
  },
  {
    place: "Hesperia",
    category: "license",
    type: "business_license",
    title: "Register covered Hesperia rental housing and complete the initial inspection",
    url: "https://www.hesperiaca.gov/1431/Rental-Housing-Business-License-and-Insp",
    profile: {
      naics: "531110",
    },
  },
  {
    place: "Hesperia",
    category: "license",
    type: "business_license",
    title: "Renew Hesperia rental housing in the assigned month",
    url: "https://www.hesperiaca.gov/1431/Rental-Housing-Business-License-and-Insp",
    profile: {
      naics: "531110",
    },
  },
  {
    place: "Yucaipa",
    category: "permit",
    type: "zoning",
    title: "Get Yucaipa zoning clearance before opening or moving to a site",
    url: "https://yucaipa.gov/business-licenses/",
    profile: {
      naics: "541511",
    },
  },
  {
    place: "Yucaipa",
    category: "permit",
    type: "home_occupation",
    title: "Check Yucaipa home occupation approval beyond a home office",
    url: "https://yucaipa.gov/business-licenses/",
    profile: {
      naics: "541511",
      homeBased: true,
    },
  },
  {
    place: "Yucaipa",
    category: "permit",
    type: "business_license",
    title: "Get Yucaipa's itinerant vendor permit for sidewalk vending",
    url: "https://ecode360.com/50437380",
    profile: {
      activities: ["sidewalk-vending"],
    },
  },
  {
    place: "Yucaipa",
    category: "permit",
    type: "business_license",
    title: "Check the Yucaipa food truck permit and its special-event exceptions",
    url: "https://ecode360.com/50437572",
    profile: {
      activities: ["food-truck"],
    },
  },
  {
    place: "Yucaipa",
    category: "license",
    type: "business_license",
    title: "Use Yucaipa's special business license process for rental dwellings",
    url: "https://yucaipa.gov/business-licenses/",
    profile: {
      naics: "531110",
    },
  },
];

it.each(rows)(
  "scopes $title and keeps it off a confirmed calendar",
  ({ place, title, type, category, profile, url }) => {
    const county = place === "San Bernardino County";
    const p: BusinessProfile = {
      state: "CA",
      county: "San Bernardino",
      city: county ? "Yucaipa" : place,
      inUnincorporatedArea: county,
      entityType: "llc",
      naics: "541511",
      ...profile,
    };
    const find = (input: BusinessProfile) =>
      evaluate(input, { asOf: date }).items.find((item) => item.title === title);
    const item = find(p);
    expect(item).toMatchObject({
      jurisdiction: county ? "county" : "city",
      category,
      obligationType: type,
      kind: "prompt",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    expect(item?.url).toContain(url);
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(find({ ...p, inUnincorporatedArea: !county })).toBeUndefined();
    if (type !== "zoning" || county) {
      expect(find({ ...p, naics: "541511", activities: [], homeBased: false })).toBeUndefined();
    }
    expect(find({ ...p, city: "Oakland", county: "Alameda" })).toBeUndefined();
    expect(
      buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
    ).toBe(false);
  },
);
