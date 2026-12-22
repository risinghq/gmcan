import * as z from "zod";

import { parseStoredJson } from "../../lib/stored-json.js";

const ThesisTopicsSchema = z.array(z.string());

export function parseThesisTopics(raw: string, label: string): string[] {
  return parseStoredJson(raw, ThesisTopicsSchema, `${label}:thesisTopics`);
}
