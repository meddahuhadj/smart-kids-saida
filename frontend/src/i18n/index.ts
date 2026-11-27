import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import ar from "./ar"
import fr from "./fr"
import en from "./en"

type Language = "ar" | "fr" | "en"
const supportedLanguages: Language[] = ["ar", "fr", "en"]

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: ar },
      fr: { translation: fr },
      en: { translation: en },
    },
    fallbackLng: "ar",
    debug: false,
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      lookupLocalStorage: "saida-language",
      caches: ["localStorage"],
    },
    interpolation: {
      escapeValue: false,
    },
  })

function updateDir(lang: Language) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  document.documentElement.dir = dir
  document.documentElement.lang = lang
}

updateDir(i18n.language as Language)
i18n.on("languageChanged", (lang) => {
  updateDir(lang as Language)
})

export { i18n, supportedLanguages }
export type { Language }
