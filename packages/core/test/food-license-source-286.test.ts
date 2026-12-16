import { expect, it } from "vitest";
import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
const rows = [
  {
    state: "OH",
    county: "Ashland",
    city: "Ashland",
    title: "Obtain and renew an Ashland County food license",
    urls: [
      "https://www.health-ashlandcounty-oh.gov/services/food-borne-illness/",
      "https://codes.ohio.gov/ohio-administrative-code/chapter-3701-21",
    ],
    before: ["https://www.health-ashlandcounty-oh.gov/food-safety"],
  },
  {
    state: "OH",
    county: "Columbiana",
    city: "Salem",
    title: "Obtain and renew a Columbiana County food license",
    urls: [
      "https://www.columbiana-health.org/food/",
      "https://www.columbiana-health.org/wp-content/uploads/Food-Facility-Planning-Application-2026.pdf",
    ],
    before: [
      "https://www.columbiana-health.org/food-safety",
      "https://www.columbiana-health.org/food-safetywp-content/uploads/Food-Facility-Planning-Application-2022.pdf",
      "https://www.columbiana-health.org/food-safetyfood/",
    ],
  },
  {
    state: "OH",
    county: "Van Wert",
    city: "Van Wert",
    title: "Obtain and renew a Van Wert County food license",
    urls: [
      "https://vanwertcountyhealth.org/food-facilities-and-food-safety/",
      "https://codes.ohio.gov/ohio-administrative-code/chapter-3701-21",
    ],
    before: ["https://vanwertcountyhealth.org/food-safety"],
  },
  {
    state: "OH",
    county: "Wyandot",
    city: "Upper Sandusky",
    title: "Obtain and renew a Wyandot County food license",
    urls: [
      "https://www.wyandothealth.com/environmental-health/food-safety/",
      "https://codes.ohio.gov/ohio-administrative-code/chapter-3701-21",
    ],
    before: ["https://www.wyandothealth.com/food-safety"],
  },
  {
    state: "MI",
    county: "Dickinson",
    city: "Iron Mountain",
    title: "Obtain and renew a Dickinson County food service license",
    urls: [
      "https://didhd.org/resrc-food-establishments",
      "https://www.michigan.gov/mdard/licensing/food/service",
    ],
    before: ["https://www.didhd.org/food-safety"],
  },
  {
    state: "MI",
    county: "Huron",
    city: "Bad Axe",
    title: "Obtain and renew a Huron County food service license",
    urls: [
      "https://www.hchd.us/foodservices",
      "https://www.hchd.us/fixed",
      "https://www.michigan.gov/mdard/licensing/food/service",
    ],
    before: ["https://www.hchd.us/food-safety", "https://www.hchd.us/food-safetyeh"],
  },
  {
    state: "MI",
    county: "Lapeer",
    city: "Lapeer",
    title: "Obtain and renew a Lapeer County food service license",
    urls: [
      "https://cms5.revize.com/revize/lapeer/departments/health/Environmental%20Health/Food/FS3-Food-Safety--Licensing-Guide.pdf",
      "https://www.michigan.gov/mdard/licensing/food/service",
      "https://cms5.revize.com/revize/lapeer/08.08.24%20COW%20Agenda%20Packet%20Revised.pdf",
    ],
    before: ["https://www.lapeercounty.org/food-safety"],
  },
  {
    state: "MI",
    county: "Montcalm",
    city: "Greenville",
    title: "Obtain and renew a Montcalm County food service license",
    urls: [
      "https://www.mmdhd.org/food-program-licensing/",
      "https://www.michigan.gov/mdard/licensing/food/service",
    ],
    before: ["https://www.montcalmcountymi.gov/food-safety"],
  },
  {
    state: "IL",
    county: "Mercer",
    city: "Aledo",
    title: "Obtain and renew a Mercer County food service permit",
    urls: ["https://www.mchdil.com/about-5"],
    before: ["https://www.mchdil.com/food-safety", "https://www.mchdil.com/food-safetyabout-5"],
  },
  {
    state: "MT",
    county: "Sheridan",
    city: "Plentywood",
    title: "Obtain and renew a Sheridan County food establishment license",
    urls: [
      "https://mca.legmt.gov/bills/mca/title_0500/chapter_0500/part_0020/section_0050/0500-0500-0020-0050.html",
      "https://dphhs.mt.gov/publichealth/EHFS/licenserenewal",
      "https://dphhs.mt.gov/publichealth/EHFS/CountyTribalHealthDepts",
      "https://dphhs.mt.gov/publicHealth/EHFS/RetailFood/",
    ],
    before: ["https://www.sheridancountymt.gov/food-safety"],
  },
];
it.each(rows)("uses current official food-license links in $county, $state", (r) => {
  const asOf = "2026-12-16";
  const profile: BusinessProfile = {
    state: r.state,
    county: r.county,
    city: r.city,
    entityType: "llc",
    naics: "722511",
    inUnincorporatedArea: true,
    activities: ["food-service"],
  };
  const item = evaluate({ ...profile, isFormed: true }, { asOf }).items.find((i) => i.title === r.title);
  expect(item?.url).toEqual(expect.arrayContaining(r.urls));
  for (const old of r.before) {
    expect(item?.url).not.toContain(old);
  }
  const step = planLaunch(profile, { startDate: asOf }).steps.find((i) => i.item.title === r.title);
  expect(step?.item.url).toEqual(item?.url);
  const dry = evaluate({ ...profile, activities: [], naics: "541611", isFormed: true }, { asOf });
  expect(dry.items.some((i) => i.title === r.title)).toBe(false);
  const event = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.find(
    (e) => e.title === r.title,
  );
  if (event) {
    expect(JSON.stringify(event)).not.toContain(r.before[0]);
  }
});
