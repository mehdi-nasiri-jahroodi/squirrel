import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json";

// With this, a text key that does not exist fails the type check.
declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

const RESOURCES = { en: { translation: en } };

export type Language = keyof typeof RESOURCES;

// Call once, before the first component is shown.
export async function setUpTranslations(language: Language) {
  await i18next.use(initReactI18next).init({
    lng: language,
    fallbackLng: "en",
    resources: RESOURCES,
    // React already makes texts safe to show.
    interpolation: { escapeValue: false },
  });

  return { language, direction: i18next.dir(language) };
}
