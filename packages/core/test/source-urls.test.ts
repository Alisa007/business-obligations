import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(json|ts)$/.test(name) ? [path] : [];
  });
const root = join(__dirname, "..");
const urls = [...files(join(root, "data")), ...files(join(root, "src"))].flatMap(
  (file) => readFileSync(file, "utf8").match(/https?:\/\/[^\s"'`<>)\\]+/g) ?? [],
);

/** Two addresses run together: one path appended to another, which the sites answer with an error. */
const runTogether = (url: string) => {
  const path = url.replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0]!;
  return /^(\/.{5,}?)\/{0,2}\1\/?$/.test(path) || path.includes("//") || /https?:/.test(path);
};

// No working replacement was found for these yet; remove each from the list as it is fixed.
const KNOWN: string[] = [
  "https://corp.delaware.gov/howtoform//alt-entitytaxinstructions/",
  "https://corp.delaware.gov/howtoform//paytaxes/",
  "https://doli.virginia.gov/resources/required-posters//employers",
  "https://dws.wyo.gov/dws-division/labor-standards/forms-and-resources/labor-law-poster//dws-division/unemployment-insurance/",
  "https://labor.delaware.gov/divisions/industrial-affairs-old/labor-law//divisions/unemployment-insurance/",
  "https://labor.nv.gov/Employer/Employer_Posters//Page/UI_Information_for_Employers",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//business-tax-forms/",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//frequently-asked-questions/business-licenses-faqs/",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//frequently-asked-questions/gross-receipts-tax-faqs/",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//frequently-asked-questions/withholding-tax-faqs/",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//trade-names-faqs",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//trade-names-faqs/",
  "https://stax.latax.la.gov/API//v1/UploadDocuments/853",
  "https://tax.nv.gov/tax-types/commerce-tax//commerce-tax/",
  "https://tax.nv.gov/tax-types/commerce-tax//tax-types/sales-tax-use-tax/",
  "https://tax.ohio.gov/business/ohio-business-taxes/commercial-activity-tax/business/ohio-business-taxes/commercial-activity-tax",
  "https://tax.utah.gov/business/corporate-income-tax/c-corp-tax//business/sales-tax/sales/",
  "https://tax.utah.gov/business/corporate-income-tax/c-corp-tax//business/withholding-overview/withholding/",
  "https://tuolumnecounty.ca.gov/1555/Hazardous-Mhttps://www.tuolumnecounty.ca.gov/DocumentCenter/View/13098/EnviroHealth-Fees-2019-20-REVISEDaterials",
  "https://workforce.alabama.gov/employers/posters//uc/employer.aspx",
  "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration//office/taxes/excise-tax-administration/sales-use-tax/sales-and-use-tax-faqs/",
  "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration//office/taxes/income-tax-administration/withholding-tax-branch/",
  "https://www.in.gov/sos/business//business-filings/business-entityreport",
  "https://www.in.gov/sos/business//taxes-fees/tax-registration",
  "https://www.labor.idaho.gov/businesses/labor-laws/required-posters//businesses/",
  "https://www.pacareerlink.pa.gov/jponline//Common/LandingPage/ReportNewHires",
  "https://www.tax.newmexico.gov/businesses/gross-receipts-overview//businesses/",
  "https://www.tax.newmexico.gov/businesses/gross-receipts-overview//businesses/withholding-tax-and-workers-compensation/",
];

test("no source address is two addresses run together", () => {
  expect(
    [
      ...new Set(
        urls.filter((url) => runTogether(url) && !KNOWN.includes(url) && !url.includes("web.archive.org")),
      ),
    ].sort(),
  ).toEqual([]);
});
