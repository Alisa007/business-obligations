import { describe, expect, it } from "vitest";
import {
  evaluate,
  localize,
  localizePlan,
  localizeText,
  planLaunch,
  STATES,
  type BusinessProfile,
  type Catalog,
} from "../src";
import { en } from "../src/locales/en";
import { es } from "../src/locales/es";
import { collectCorpus } from "./helpers/i18n-corpus";
import { loadMessages } from "./helpers/messages";

/** Every text the engine can show and its Spanish, worked out once for the tests that go through all of them. */
let translatedCorpus:
  { corpus: ReturnType<typeof collectCorpus>["corpus"]; spanish: Map<string, string> } | undefined;
function corpusInSpanish() {
  if (!translatedCorpus) {
    const { corpus } = collectCorpus();
    translatedCorpus = {
      corpus,
      spanish: new Map([...corpus].map(([text]) => [text, localizeText(text, es)])),
    };
  }
  return translatedCorpus;
}

/** The message whose English is closest to `text`, to show what a reworded text used to say. */
function nearestMessage(text: string, messages: [string, string][]): string {
  const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}$%]+/gu) ?? []);
  const mine = words(text);
  let best = "";
  let bestScore = 0.6;
  for (const [id, en] of messages) {
    const theirs = words(en);
    const shared = [...mine].filter((w) => theirs.has(w)).length;
    const score = shared / (mine.size + theirs.size - shared || 1);
    if (score > bestScore) {
      best = ` (reworded from message "${id}"? update its English and review the Spanish)`;
      bestScore = score;
    }
  }
  return best;
}

const base: BusinessProfile = {
  entityType: "llc",
  zip: "10001",
  city: "New York",
  county: "New York",
  state: "NY",
  industry: "restaurant",
  employeeCount: 4,
  sellsTaxableGoods: true,
  usesTradeName: true,
};

describe("localizeText", () => {
  const catalog: Catalog = {
    locale: "xx",
    strings: { Annual: "Anual", "April 15": "15 abril" },
    patterns: [
      ["File {1:n} forms in {2!}", "Presentar {1} formularios en {2}"],
      ["{1:w} online", "{1} en línea"],
      ["Renew {1} license; due {2!}", "Renovar licencia de {1}; vence {2}"],
    ],
    months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    monthDay: "{day} {month}",
  };

  it("prefers an exact string, then a pattern", () => {
    expect(localizeText("Annual", catalog)).toBe("Anual");
    expect(localizeText("$30 online", catalog)).toBe("$30 en línea");
  });

  it("translates the parts of a pattern in turn", () => {
    expect(localizeText("Renew Austin license; due Annual", catalog)).toBe(
      "Renovar licencia de Austin; vence Anual",
    );
  });

  it("leaves a text alone when a required part has no translation", () => {
    expect(localizeText("Renew Austin license; due sometime", catalog)).toBe(
      "Renew Austin license; due sometime",
    );
    expect(localizeText("File 3 forms in nowhere", catalog)).toBe("File 3 forms in nowhere");
  });

  it("respects typed parts", () => {
    expect(localizeText("two forms online", catalog)).toBe("two forms online");
    expect(localizeText("File x forms in Annual", catalog)).toBe("File x forms in Annual");
  });

  it("converts a text that is only dates, never dates inside a sentence", () => {
    expect(localizeText("April 15", catalog)).toBe("15 abril");
    expect(localizeText("January 31, April 30", catalog)).toBe("31 ene, 30 abr");
    expect(localizeText("File by April 15 or pay a penalty", catalog)).toBe(
      "File by April 15 or pay a penalty",
    );
  });

  it("translates a sentence list only when every sentence has a translation", () => {
    const sentences: Catalog = { locale: "xx", strings: { "One.": "Uno.", "Two.": "Dos." } };
    expect(localizeText("One. Two.", sentences)).toBe("Uno. Dos.");
    expect(localizeText("One. Three.", sentences)).toBe("One. Three.");
  });

  it("keeps surrounding whitespace", () => {
    expect(localizeText(" Annual ", catalog)).toBe(" Anual ");
  });
});

describe("en catalog", () => {
  it("names enum values", () => {
    const result = localize(evaluate(base, { asOf: "2026-01-01" }), en);
    const annual = result.items.find((i) => i.frequency === "annual");
    expect(annual?.labels.frequency).toBe("Annual");
    expect(result.locale).toBe("en");
  });
});

describe("es catalog", () => {
  const asOf = "2026-01-01";

  it("translates the plan, its phases and the labels", () => {
    const plan = planLaunch({ ...base, state: "TX", county: "Travis", city: "Austin" }, { startDate: asOf });
    const localized = localizePlan(plan, es);
    expect(localized.locale).toBe("es");
    expect(localized.phases[0]?.title).toBe("Preparar la presentación");
    expect(localized.steps.length).toBe(plan.steps.length);
    const ein = localized.result.items.find((i) => i.ruleId === "fed.ein");
    expect(ein?.title).toBe("Obtener un Número de Identificación de Empleador (EIN)");
    expect(ein?.labels.category).toBe("Registro");
    expect(ein?.labels.filingMethod).toContain("En línea");
    expect(localized.result.disclaimer).toMatch(/^Información general/);
    // The same items are used in the phases, the steps and the result.
    const step = localized.steps.find((s) => s.item.ruleId === "fed.ein");
    expect(step?.item.title).toBe(ein?.title);
  });

  it("keeps ids, dates and amounts as they were", () => {
    const result = evaluate(base, { asOf });
    const localized = localize(result, es);
    expect(localized.items.map((i) => i.id)).toEqual(result.items.map((i) => i.id));
    expect(localized.items.map((i) => i.nextDue)).toEqual(result.items.map((i) => i.nextDue));
    expect(localized.items.map((i) => i.cost?.amount)).toEqual(result.items.map((i) => i.cost?.amount));
  });

  it("writes dates inside a deadline in Spanish", () => {
    expect(localizeText("April 30, July 31, October 31, January 31", es)).toBe(
      "30 de abril, 31 de julio, 31 de octubre, 31 de enero",
    );
  });

  it("translates every text the engine can show", { timeout: 120_000 }, () => {
    // Official agency names (the `authority` field) stay as the agency writes them.
    const { corpus, spanish } = corpusInSpanish();
    const missing = [...corpus].filter(
      ([text, meta]) => meta.field !== "authority" && spanish.get(text) === text,
    );
    const known: [string, string][] = loadMessages("es").flatMap(({ english }) => Object.entries(english));
    const untranslated = missing.map(
      ([text, meta]) => `[${meta.ruleId}] ${meta.field}: ${text}${nearestMessage(text, known)}`,
    );
    expect(untranslated, "add the Spanish to src/locales/es/messages").toEqual([]);
  });

  it("translates whole sentences, not only the dates or names inside them", { timeout: 120_000 }, () => {
    // A text counts as changed once a date in it is translated, so also look for English words that are left over.
    const english = /(?<![-\p{L}])(the|when|must|your|are|is|before|after|within|each|if)(?![-\p{L}])/u;
    // Official names stay in English: "Secretary of the State", "Admissions to the Bar", "St. John the Baptist".
    const officialName = /\b(of|to|for|John) the (?=\p{Lu})/gu;
    const { corpus, spanish } = corpusInSpanish();
    const half = [...corpus]
      .filter(([, meta]) => meta.field !== "authority")
      .map(([text]) => spanish.get(text) ?? text)
      .filter((text) => english.test(text.replace(officialName, "")));
    expect(half).toEqual([]);
  });

  it("leaves no English template word in a translated rule text", () => {
    const result = localize(evaluate(base, { asOf }), es);
    for (const item of result.items) {
      expect(item.description).not.toMatch(/\b(the|and|must|required)\b/i);
      expect(item.reason).not.toMatch(/\b(the|and|must|required)\b/i);
    }
  });

  it("translates the explanatory text of every state, not only its rules", () => {
    const untranslated: string[] = [];
    for (const state of Object.values(STATES)) {
      if (localizeText(state.entityTax, es) === state.entityTax) {
        untranslated.push(`${state.code} entityTax: ${state.entityTax}`);
      }
      // Permit names are translated with the state suffix item titles use.
      const withState = `${state.salesTax.permit} (${state.name})`;
      if (localizeText(withState, es) === withState) {
        untranslated.push(`${state.code} permit: ${state.salesTax.permit}`);
      }
    }
    expect(untranslated).toEqual([]);
  });

  it("writes place names that have a Spanish name in Spanish, and leaves the rest as they are", () => {
    expect(localizeText("New York", es)).toBe("Nueva York");
    expect(localizeText("New Orleans", es)).toBe("Nueva Orleans");
    expect(localizeText("St. Louis", es)).toBe("San Luis");
    expect(localizeText("Houston", es)).toBe("Houston");
    expect(localizeText("City licensing agency: New York / Bronx County", es)).toBe(
      "Agencia de licencias de la ciudad: Nueva York / condado de Bronx",
    );
  });
});
