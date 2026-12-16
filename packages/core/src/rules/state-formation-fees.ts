import type { ItemDraft, ResolvedProfile } from "../types";

const CA_LLC_FORMATION_FEES =
  "https://www.sos.ca.gov/business-programs/cannabizfile/cannabis-forms-and-fees/limited-liability-companies-llc-california";

export function formationFeeDetails(
  profile: ResolvedProfile,
  formationLinks: string[],
): Pick<ItemDraft, "cost" | "url" | "processingTime"> {
  if (profile.formationState !== "CA") {
    return { url: formationLinks };
  }
  // The Secretary of State publishes the date of the oldest filings it is working on, not a fixed time.
  const processingTime =
    "A few business days online, about two weeks by mail (Secretary of State queue on December 15, 2026; it grows around year end)";
  if (profile.entityType !== "llc") {
    return { url: formationLinks, processingTime };
  }
  return {
    cost: { basis: "flat", amount: 70, currency: "USD" },
    url: [CA_LLC_FORMATION_FEES, ...formationLinks],
    processingTime,
  };
}
