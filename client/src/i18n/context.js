// The chosen language and the translate function, for use in any component.
import { createContext, useContext } from "react";
import { translate } from "./translate.js";

export const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  t: (text, vars) => translate("en", text, vars),
});

export const useT = () => useContext(LanguageContext).t;
export const useLanguage = () => useContext(LanguageContext);
