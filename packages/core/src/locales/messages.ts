/**
 * Translatable messages live in two kinds of file per topic, with the same message ids in both:
 *
 * - the English file (`locales/en/messages/<topic>.json`): `{ "<id>": "English text" }`, the one source of the English;
 * - a locale's file (`locales/<locale>/messages/<topic>.json`): `{ "<id>": { "text": "...", "of": "<hash>" } }`, the
 *   translation and `of`, a short hash of the English it was written for. When the English changes, the hash no longer
 *   matches and a test reports the message as out of date until the translation is reviewed and stamped again
 *   (`npm run i18n:stamp -- <locale> <id>`).
 *
 * The id is what identifies a message, so rewording the English keeps its entry.
 */
export interface Translation {
  text: string;
  /** The first eight hex digits of the SHA-1 of the English text the translation was written for. */
  of: string;
}

/** The English file of a topic, or (in the built bundles, which drop the ids) its texts in the shared bundle order. */
export type EnglishMessages = Readonly<Record<string, string>> | readonly string[];

/** A locale's file of a topic, or (in the built bundles) its texts in the same bundle order as English; `null` where missing. */
export type Translations = Readonly<Record<string, Translation>> | readonly (string | null)[];

/**
 * The exact-text translations (`Catalog.strings`) for pairs of an English file and its locale file: the English text of
 * each message to its translation. Texts are matched by their English wording at run time, so a message whose English no
 * longer matches the engine's text is not found (the tests report it).
 */
export function stringsOf(...files: [EnglishMessages, Translations][]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [english, translations] of files) {
    if (Array.isArray(english)) {
      const list = translations as readonly (string | null)[];
      (english as readonly string[]).forEach((en, i) => {
        const text = list[i];
        if (text) {
          out[en] = text;
        }
      });
    } else {
      const byId = translations as Readonly<Record<string, Translation>>;
      for (const [id, en] of Object.entries(english as Readonly<Record<string, string>>)) {
        const translation = byId[id];
        if (translation !== undefined) {
          out[en] = translation.text;
        }
      }
    }
  }
  return out;
}
