import type { ItemDraft, ResolvedProfile } from "../types";

const CA_LLC_FORMATION_FEES =
  "https://www.sos.ca.gov/business-programs/cannabizfile/cannabis-forms-and-fees/limited-liability-companies-llc-california";

export function formationFeeDetails(
  profile: ResolvedProfile,
  formationLinks: string[],
): Pick<ItemDraft, "cost" | "url"> {
  if (profile.formationState !== "CA" || profile.entityType !== "llc") {
    return { url: formationLinks };
  }
  return {
    cost: { basis: "flat", amount: 70, currency: "USD" },
    url: [CA_LLC_FORMATION_FEES, ...formationLinks],
  };
}
