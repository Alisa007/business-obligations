import { hasStaff } from "../entity";
import type { ItemDraft, Rule } from "../types";

export const californiaIndustryWageChecks: Rule = {
  id: "state.california-industry-wage-checks",
  description: "California industry-specific wage coverage checks",
  inputs: ["employeeCount", "multistate", "industry", "foodService", "naics", "activities"],
  when: (p) => p.presence.some((x) => x.state === "CA" && hasStaff(x)),
  items: (p) => {
    // A payroll address or industry code alone cannot establish the chain or facility tests.
    const prompt = {
      category: "recordkeeping" as const,
      jurisdiction: "state" as const,
      state: "CA",
      authority: "California Labor Commissioner",
      frequency: "ongoing" as const,
      kind: "prompt" as const,
      verificationLevel: "page_only" as const,
      reason: "Has employees working in California",
    };
    const items: ItemDraft[] = [];
    if (p.foodService) {
      items.push({
        ...prompt,
        key: "fast-food",
        title: "Check California's fast-food minimum wage",
        description:
          "California's fast-food law generally covers limited-service restaurants in standardized national chains with at least 60 establishments and more than half of gross revenue from food or beverages for immediate consumption. A franchise can qualify; specific establishments are exempt. The state order sets a floor of $20 per hour from April 1, 2024. Confirm current rates and any higher general local minimum with the Labor Commissioner.",
        url: [
          "https://www.dir.ca.gov/dlse/Fast-Food-Minimum-Wage-FAQ.htm",
          "https://www.dir.ca.gov/t8/11000_1.html",
        ],
      });
    }
    if (
      p.industry === "healthcare" ||
      p.naics?.startsWith("62") ||
      p.activities?.includes("healthcare-facility-services")
    ) {
      items.push({
        ...prompt,
        key: "health-care",
        title: "Check California's health care worker minimum wage",
        description:
          "Use the state's wage schedule for the facility category and effective date, not one rate for all health care workers. The rules can cover patient care and support workers, including some contractor employees. Some facilities and roles are excluded. If you supply staff to a covered facility, check joint employment and the more-than-half-of-a-workweek test. For a covered exempt worker, the salary floor is the greater of 1.5 times the applicable health care wage or twice the statewide minimum wage, on a full-time basis. Duties still matter.",
        url: [
          "https://www.dir.ca.gov/dlse/Health-Care-Worker-Minimum-Wage-FAQ.htm",
          "https://www.dir.ca.gov/iwc/MW-2026-Supplement-Health-Care.pdf",
        ],
      });
    }
    if (/^(111|112|1151|1152)/.test(p.naics ?? "") || p.activities?.includes("agricultural-employment")) {
      items.push({
        ...prompt,
        key: "agricultural-workers",
        category: "payment",
        verificationLevel: "requirement",
        obligationType: "minimum_wage",
        title: "Check California's minimum wage for certain agricultural workers",
        description:
          "Starting January 1, 2027, California requires $20.40 per hour for approved temporary or seasonal agricultural employees from outside the state and for California residents doing the same or substantially similar work during the same period for the same employer in the same county. The out-of-state hires must be covered by the specific state-approved application or job-order process. This is not a blanket farmworker wage. Make the official supplement available next to the applicable wage order.",
        cost: { basis: "free", amount: 0, currency: "USD" },
        url: [
          "https://www.dir.ca.gov/iwc/MW-2027-Supplement-Certain-Agricultural-Workers.pdf",
          "https://www.dir.ca.gov/dlse/minimum_wage.htm",
        ],
      });
    }
    return items;
  },
};
