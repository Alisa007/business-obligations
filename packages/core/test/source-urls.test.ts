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
  "https://labor.nv.gov/Employer/Employer_Posters//Page/UI_Information_for_Employers",
  "https://stax.latax.la.gov/API//v1/UploadDocuments/853",
  "https://tax.utah.gov/business/corporate-income-tax/c-corp-tax//business/withholding-overview/withholding/",
  "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration//office/taxes/excise-tax-administration/sales-use-tax/sales-and-use-tax-faqs/",
  "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration//office/taxes/income-tax-administration/withholding-tax-branch/",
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

// Replaced addresses that returned errors or the wrong program page (even with HTTP 200).
const DEAD = [
  "https://tax.nv.gov/tax-types/commerce-tax//tax-types/sales-tax-use-tax/",
  "https://www.sos.ok.gov/business/default.aspx/business/fees.aspx",
  "https://www.sos.ok.gov/business/default.aspx/corp/tradeName.aspx?Ety=3",
  "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/FileOnline.aspx/Pages/BusinessServices/BusinessEntities/Fees.aspx",
  "https://ocfa.org/about-us/member-cities/",
  "https://tax.nv.gov/tax-types/commerce-tax//commerce-tax/",
  "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/FileOnline.aspx/Pages/BusinessServices/Trademarks/GeneralInformation.aspx",
  "https://dfi.wi.gov/Pages/BusinessServices/BusinessEntities/FileOnline.aspx/Documents/BusinessServices/BusinessEntities/Forms/CORP5i.pdf",
  "https://www.revenue.wi.gov/Pages/FAQS/ise-crpginfo.aspx/Pages/Businesses/home.aspx",
  "https://www.revenue.wi.gov/Pages/FAQS/ise-crpginfo.aspx/Pages/Withholding/home.aspx",
  "https://www.revenue.wi.gov/Pages/FAQS/ise-crpginfo.aspx/Pages/FAQS/pcs-seller.aspx",
  "https://llr.sc.gov/wage/posters.aspx/employers",
  "https://tax.ohio.gov/business/ohio-business-taxes/commercial-activity-tax/business/ohio-business-taxes/commercial-activity-tax",
  "https://workforce.alabama.gov/employers/posters//uc/employer.aspx",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//trade-names-faqs",
  "https://revenue.delaware.gov/frequently-asked-questions/corporate-income-tax-faqs//trade-names-faqs/",
  "https://revenue.ky.gov/Business/Pages/default.aspx/Business/Sales-Use-Tax/Pages/default.aspx",
  "https://revenue.ky.gov/Business/Pages/default.aspx/Business/Pages/Employer-Payroll-Withholding.aspx",
  "https://tax.wv.gov/Business/CorporateIncomeTax/Pages/CorporateIncomeTaxPriorYears.aspx/Business/SalesAndUseTax/Pages/SalesAndUseTax.aspx",
  "https://tax.wv.gov/Business/CorporateIncomeTax/Pages/CorporateIncomeTaxPriorYears.aspx/Business/BusinessRegistration/Pages/BusinessRegistrationQuestionsAndAnswers.aspx",
  "https://labor.illinois.gov/employers/posters.html/employer-resources/taxes-reporting/are-you-a-new-employer-register.html",
  "https://www.ksrevenue.gov/bustaxtypescorp.html/bustaxtypeswh.html",
  "https://www.ksrevenue.gov/bustaxtypescorp.html/bustaxtypessales.html",
  "https://dlr.sd.gov/employment_laws/posting_requirements.aspx/ra/businesses/registration.aspx",
  "https://floridarevenue.com/taxes/taxesfees/Pages/corporate.aspx/taxes/taxesfees/Pages/sales_tax.aspx",
  "https://floridarevenue.com/taxes/taxesfees/Pages/corporate.aspx/taxes/taxesfees/Pages/reemployment.aspx",
  "https://tax.vermont.gov/business/corporate-income-tax/business/sales-and-use-tax",
  "https://tax.vermont.gov/business/corporate-income-tax/business/withholding",
  "https://tpp.scpafl.org/tangible-personal-property",
  "https://www.scpafl.org/tangible-personal-property",
  "https://jobs.utah.gov/employer/business/empposter.pdf/ui/employer.html",
  "2025_D-20_Book_Final_wLinks_02272026.pdf/sites/default/files",
];

const DEAD_EXACT = new Set(["https://www.tax.newmexico.gov/businesses/gross-receipts-overview//businesses/"]);

test("no source address is one that is known to be dead", () => {
  expect(urls.filter((url) => DEAD_EXACT.has(url) || DEAD.some((dead) => url.includes(dead)))).toEqual([]);
});
