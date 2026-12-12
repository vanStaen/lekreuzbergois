import React from "react";
import { useTranslation } from "react-i18next";

import "./SwipeHint.less";

// Swipe left / right illustration: a fingertip sliding between two chevrons.
export const SwipeHint = ({ visible }) => {
  const { t } = useTranslation();
  return (
    <div className={`swipeHint ${visible ? "is-visible" : ""}`} aria-hidden={!visible}>
      <svg className="swipeHint__art" viewBox="0 0 160 60" width="160" height="60">
        <path className="swipeHint__chevron swipeHint__chevron--left" d="M18 18 L6 30 L18 42" />
        <path className="swipeHint__chevron swipeHint__chevron--right" d="M142 18 L154 30 L142 42" />
        <line className="swipeHint__track" x1="34" y1="30" x2="126" y2="30" />
        <circle className="swipeHint__finger" cx="80" cy="30" r="11" />
      </svg>
      <div className="swipeHint__label">{t("gallery.swipe")}</div>
    </div>
  );
};
