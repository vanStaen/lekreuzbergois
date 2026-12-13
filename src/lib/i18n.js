import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const dataEn = require('./languages/en/translation.json');
const dataDe = require('./languages/de/translation.json');
const dataFr = require('./languages/fr/translation.json');

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  // for all options read: https://www.i18next.com/overview/configuration-options
  .init({
    debug: false,
    fallbackLng: 'en',
    // The language switch uses region codes (en-US, de-DE, fr-FR): map any
    // detected language onto one of them. A choice made with the switch is
    // stored in localStorage and wins over the browser language next visit.
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      convertDetectedLanguage: (lng) => {
        if (lng.startsWith('de')) return 'de-DE';
        if (lng.startsWith('fr')) return 'fr-FR';
        return 'en-US';
      },
    },
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    resources: {
      en: {
        translation: dataEn
      },
      de: {
        translation: dataDe
      },
      fr: {
        translation: dataFr
      }
    }
  })

export default i18n;