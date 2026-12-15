import type { Catalog } from "../i18n";
import catalog from "./en.json";

/**
 * English display labels (`en.json`). The engine's own text is already English, so this catalog only names the enum
 * values (`labels.frequency` is "Every five years" instead of `every_five_years`) and the entity types.
 */
export const en: Catalog = catalog;
