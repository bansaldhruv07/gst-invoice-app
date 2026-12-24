// Turns an English screen text into another language. The English text is the
// key, so a text with no translation simply stays in English.
import hi from "./hi.js";

export const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी"],
];

const DICTIONARIES = { en: {}, hi };

export function translate(lang, text, vars) {
  const found = DICTIONARIES[lang]?.[text];
  let result = found ?? text;
  if (vars) {
    for (const [key, value] of Object.entries(vars)) result = result.split(`{${key}}`).join(String(value));
  }
  return result;
}

export const isLanguage = (code) => LANGUAGES.some(([value]) => value === code);
