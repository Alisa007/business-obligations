/**
 * The patterns that name a county ("... {1} County ..." / "condado de {1}") also exist for the other kinds of county
 * equivalent the engine writes (see `countyLabel`): "{1} Borough", "{1} Census Area", "{1} Planning Region",
 * "City of {1}", and a name that already carries its kind ("Juneau City and Borough", "Capitol Region", "Carson City"),
 * which is kept as it is. Louisiana parishes have their own patterns.
 */
const KINDS: { english: (part: string) => string; spanish: (part: string) => string }[] = [
  { english: (p) => `${p} Borough`, spanish: (p) => `borough de ${p}` },
  { english: (p) => `${p} Census Area`, spanish: (p) => `área censal de ${p}` },
  { english: (p) => `${p} Planning Region`, spanish: (p) => `región de planificación de ${p}` },
  { english: (p) => `City of ${p}`, spanish: (p) => `ciudad de ${p}` },
  { english: (p) => p, spanish: (p) => p },
];

const COUNTY = /(\{(\d)[^}]*\}) County\b/;

export function withCountyKinds(list: [english: string, localized: string][]): [string, string][] {
  const extra: [string, string][] = [];
  for (const [english, localized] of list) {
    const m = COUNTY.exec(english);
    if (!m) {
      continue;
    }
    const [, token, n] = m as unknown as [string, string, string];
    const spanishCounty = `condado de {${n}}`;
    if (!localized.includes(spanishCounty)) {
      continue;
    }
    for (const kind of KINDS) {
      extra.push([
        english.replace(COUNTY, kind.english(token)),
        localized.replace(spanishCounty, kind.spanish(`{${n}}`)),
      ]);
    }
  }
  return extra;
}
