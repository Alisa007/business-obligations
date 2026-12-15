/**
 * A translatable message: the English text and its translation into each locale, under a stable id. The id is what
 * identifies the message, so rewording the English keeps its entry and the translation next to it is easy to find and
 * update; a locale's files hold the locale's own field only (`{ en, es }` in the Spanish files).
 */
export type Message = { en: string } & Record<string, string>;

/** One `messages/*.json` file: message ids to messages. */
export type MessageFile = Record<string, Message>;

/**
 * The exact-text translations (`Catalog.strings`) of a locale's message files: each message's English text to its
 * translation. Texts are matched by their English wording at run time, so a message whose English no longer matches
 * the engine's text is simply not found (the tests report it).
 */
export function stringsOf(locale: string, ...files: MessageFile[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of files) {
    for (const message of Object.values(file)) {
      const translation = message[locale];
      if (translation !== undefined) {
        out[message.en] = translation;
      }
    }
  }
  return out;
}
