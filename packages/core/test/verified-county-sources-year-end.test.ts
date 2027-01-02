import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

interface Case {
  location: Partial<BusinessProfile>;
  title: string;
  source: string;
  oldSource?: string;
  fee?: [string, string];
  penalty?: number;
}

const cases: Case[] = [
  {
    location: { state: "OH", county: "Darke", city: "Greenville" },
    title: "Obtain and renew a Darke County food license",
    source: "https://darkecountyhealth.org/wp-content/uploads/2026/08/2026FeesUpdate.pdf",
    penalty: 25,
  },
  {
    location: { state: "OH", county: "Marion", city: "Marion" },
    title: "Obtain and renew a Marion County food license",
    source: "https://marionpublichealth.org/wp-content/uploads/2026/01/Food-Fee-for-Website.pdf",
    penalty: 25,
  },
  {
    location: { state: "OH", county: "Crawford", city: "Bucyrus" },
    title: "Obtain and renew a Crawford County food license",
    source: "https://crawfordhealth.org/wp-content/uploads/2026/02/2026-Environmental-Health-Fees.pdf",
    fee: ["$103.06", "$103.06"],
  },
  {
    location: { state: "OH", county: "Meigs", city: "Pomeroy" },
    title: "Obtain and renew a Meigs County food license",
    source: "https://meigs-health.com/wp-content/uploads/2025/10/2026-Environmental-Health-Fees.pdf",
    fee: ["$118 for low risk", "$118 para bajo riesgo"],
    penalty: 25,
  },
  {
    location: { state: "OH", county: "Monroe", city: "Woodsfield" },
    title: "Obtain and renew a Monroe County food license",
    source: "https://www.monroecountyohio.net/2020%20Adopted%20License%20Fees.pdf?t=202404231025210",
    oldSource: "https://www.monroecountymuseum.com/DocumentCenter/View/721/2022-Fee-Schedule-PDF",
    fee: ["$200–$783 commercial", "$200–$783 comerciales"],
    penalty: 25,
  },
  {
    location: { state: "IA", county: "Johnson", city: "Iowa City" },
    title: "Obtain and renew a Johnson County food establishment license",
    source: "https://www.legis.iowa.gov/docs/code/2026/137F.html",
  },
  {
    location: { state: "IA", county: "Buena Vista", city: "Storm Lake" },
    title: "Obtain and renew a Buena Vista County food establishment license",
    source: "https://www.legis.iowa.gov/docs/code/2026/137F.html",
  },
  {
    location: { state: "IA", county: "Linn", city: "Cedar Rapids", foodService: true },
    title: "Obtain a Linn County food establishment license",
    source: "https://www.linncountyiowa.gov/603/Food-Safety",
  },
  {
    location: { state: "MN", county: "Aitkin", city: "Aitkin" },
    title: "Obtain and renew an Aitkin County food license",
    source: "https://www.revisor.mn.gov/statutes/cite/157.16",
    oldSource: "https://www.co.aitkin.mn.us/board/2018/01-23-2018/5A-012318.pdf",
    fee: ["$300 base", "base de $300"],
  },
  {
    location: { state: "MN", county: "Big Stone", city: "Ortonville" },
    title: "Obtain and renew the applicable food establishment license",
    source: "https://www.revisor.mn.gov/statutes/cite/157.16",
    oldSource: "https://www.co.aitkin.mn.us/board/2018/01-23-2018/5A-012318.pdf",
    fee: ["Local fees differ", "Las tarifas locales difieren"],
  },
  {
    location: { state: "IL", county: "DeKalb", city: "DeKalb" },
    title: "Obtain and renew a DeKalb County food permit",
    source: "https://health.dekalbcounty.org/services/food-safety/",
    oldSource: "https://dekalbcounty.org/wp-content/uploads/2018/12/fn-misc-revenue.pdf",
  },
  {
    location: { state: "NY", county: "Franklin", city: "Malone", activities: ["lodging"] },
    title: "File the Franklin County occupancy tax return",
    source:
      "https://cms8.revize.com/revize/franklincountyny/Document_Center/Administrative/Board%20Of%20Legislators/2021-2030/2024/Adopted%20Local%20Law%203%20of%202024%20Franklin%20County%20%20Room%20Occupancy%20Tax%20Law.pdf",
    penalty: 5,
  },
];

it.each(cases)("uses operative official source and fee evidence for $title", (row) => {
  const profile = {
    entityType: "llc",
    isFormed: true,
    activities: ["food-service"],
    ...row.location,
  } as BusinessProfile;
  const result = evaluate(profile, { asOf: "2026-12-31" });
  const item = result.items.find((candidate) => candidate.title === row.title);
  expect(item?.url, row.title).toContain(row.source);
  const translated = localize(result, es).items.find((candidate) => candidate.id === item?.id);
  expect(translated?.url).toContain(row.source);
  if (row.oldSource) {
    expect(item?.url).not.toContain(row.oldSource);
  }
  if (row.fee) {
    expect(item?.cost.note).toContain(row.fee[0]);
    expect(translated?.cost.note).toContain(row.fee[1]);
  }
  if (row.penalty) {
    expect(item?.penalty).toMatchObject({ basis: "percent", rate: row.penalty });
  }
});
