import type { ResolvedProfile } from "../types";
import { matchesCaliforniaFixedFoodProfile } from "./california-permits";

/** A fixed food facility in California: the profile is not a mobile, cottage or home operation. */
export function californiaFixedFood(p: ResolvedProfile): boolean {
  return p.state === "CA" && matchesCaliforniaFixedFoodProfile(p);
}
