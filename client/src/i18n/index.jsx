// The language of the screens. English is the default; the choice is remembered
// on this device. Bills, PDFs and GST reports stay in English because buyers,
// banks and the tax office read them.
import { useState, useEffect, useCallback, useMemo } from "react";
import { Globe } from "lucide-react";
import { translate, isLanguage, LANGUAGES } from "./translate.js";
import { LanguageContext, useLanguage } from "./context.js";

const KEY = "language";

function firstLanguage() {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    /* storage may be blocked */
  }
  return "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(firstLanguage);

  const setLang = useCallback((code) => {
    if (!isLanguage(code)) return;
    setLangState(code);
    try {
      localStorage.setItem(KEY, code);
    } catch {
      /* the choice just lasts until the page is closed */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t: (text, vars) => translate(lang, text, vars) }),
    [lang, setLang],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// A small language chooser for the header and the sign-in screens
export function LanguageSwitcher({ className = "" }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <label className={`relative inline-flex items-center ${className}`} title={t("Language")}>
      <Globe aria-hidden="true" className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-500" />
      <span className="sr-only">{t("Language")}</span>
      <select value={lang} onChange={(e) => setLang(e.target.value)}
        className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-sm font-semibold text-slate-700 shadow-sm hover:border-brand-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}
