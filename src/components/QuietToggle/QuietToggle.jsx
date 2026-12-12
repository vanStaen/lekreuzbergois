import React from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";

import "./QuietToggle.less";

// The explicit switch, kept deliberately discreet: a tiny "18+" mark.
// Locked: clicking asks for the access code. Unlocked: clicking hides again.
export const QuietToggle = observer(() => {
  const { t } = useTranslation();
  const on = pageStore.showSensiblePictures;

  const handleClick = () => {
    if (on) {
      pageStore.setShowSensiblePictures(false);
    } else {
      pageStore.setShowPinInput(true);
    }
  };

  return (
    <button
      type="button"
      className={`quietToggle ${on ? "quietToggle--on" : ""}`}
      onClick={handleClick}
      aria-pressed={on}
      title={on ? t("gallery.hideExplicit") : t("gallery.showExplicit")}
    >
      <span className="quietToggle__dot" />
      <span className="quietToggle__label">18+</span>
      <span className="quietToggle__hint">
        {on ? t("gallery.hideExplicit") : t("gallery.showExplicit")}
      </span>
    </button>
  );
});
