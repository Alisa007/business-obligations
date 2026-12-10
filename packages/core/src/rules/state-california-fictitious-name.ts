import type { ItemDraft, ResolvedProfile } from "../types";

const CA_FBN_SOURCES = [
  "https://www.sos.ca.gov/business-programs/business-entities/faqs",
  "https://www.sutter.gov/government/county-departments/clerk-recorder/fictitious-business-name-statements",
  "https://tularecounty.ca.gov/assessor/county-clerk-recorder/fictitious-business-names/frequently-asked-questions",
];

function californiaFbnExpiry(filed: string): string {
  const year = Number(filed.slice(0, 4)) + 5;
  const month = Number(filed.slice(5, 7));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Number(filed.slice(8, 10)), lastDay);
  return `${String(year)}-${filed.slice(5, 7)}-${String(day).padStart(2, "0")}`;
}

export function californiaFictitiousName(p: ResolvedProfile): ItemDraft {
  const filed = p.californiaFictitiousNameFiledOn;
  const authority = p.county
    ? `${p.county.replace(/ county$/i, "")} County — County clerk`
    : "County clerk at the principal California place of business";
  return {
    title: filed
      ? "Renew the California fictitious business name statement"
      : "File a California fictitious business name statement",
    category: "registration",
    jurisdiction: "county",
    state: "CA",
    authority,
    description:
      "A for-profit business using a fictitious name generally files in the county of its principal place of business in California, not in every county where it operates. If filing is required but the business has no place of business in California, file in Sacramento County. The statement normally expires five years after filing; a qualifying change or abandonment can end it sooner.",
    frequency: "once",
    deadline: filed
      ? "Normally five years after filing, unless the statement expires sooner"
      : "Normally within 40 days after beginning to transact business under the name",
    ...(filed ? { due: { type: "date" as const, date: californiaFbnExpiry(filed) } } : {}),
    renewal:
      "Refile before the five-year expiration if you still use the name; check earlier expiration rules when facts change.",
    reason: "Business operates under a trade name",
    url: CA_FBN_SOURCES,
  };
}
