import React from "react";
import { useTranslation } from "react-i18next";

const LANGS = [
  ["en-US", "EN"],
  ["de-DE", "DE"],
  ["fr-FR", "FR"],
];

export const LanguageSwitch = ({ className = "langSwitch" }) => {
  const { i18n } = useTranslation();
  return (
    <div className={className}>
      {LANGS.map(([code, label]) => (
        <button
          type="button"
          key={code}
          className={i18n.language === code ? "is-active" : ""}
          onClick={() => i18n.changeLanguage(code)}
        >
          {label}
        </button>
      ))}
    </div>
  );
};
