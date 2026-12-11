import type { EntityType } from "./types";

/** An entity type in words, for text people read: never the identifier ("sole_proprietorship"). */
export const ENTITY_NAMES: Record<EntityType, string> = {
  sole_proprietorship: "sole proprietorship",
  partnership: "general partnership",
  llc: "LLC",
  pllc: "professional LLC",
  lp: "limited partnership",
  llp: "limited liability partnership",
  c_corp: "C corporation",
  s_corp: "S corporation",
  pc: "professional corporation",
  benefit_corp: "benefit corporation",
  nonprofit: "nonprofit",
};

export const TAX_TREATMENT_NAMES = {
  sole_prop: "a sole proprietorship",
  partnership: "a partnership",
  c_corp: "a C corporation",
  s_corp: "an S corporation",
  nonprofit: "a nonprofit",
} as const;

export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
