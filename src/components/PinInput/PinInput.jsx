import React, { useEffect, useRef, useState } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";

import "./PinInput.less";

const LENGTH = 4;

export const PinInput = observer(() => {
  const [digits, setDigits] = useState(Array(LENGTH).fill(""));
  const [isNope, setIsNope] = useState(false);
  const inputs = useRef([]);
  const { t } = useTranslation();

  const close = () => pageStore.setShowPinInput(false);

  useEffect(() => {
    inputs.current[0] && inputs.current[0].focus();
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (values) => {
    if (values.join("") === String(process.env.SECRET_PIN)) {
      pageStore.setShowSensiblePictures(true);
      close();
    } else {
      setIsNope(true);
      setDigits(Array(LENGTH).fill(""));
      inputs.current[0] && inputs.current[0].focus();
    }
  };

  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setIsNope(false);
    if (digit && index < LENGTH - 1) inputs.current[index + 1].focus();
    if (digit && next.every((d) => d !== "")) submit(next);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1].focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1].focus();
    } else if (e.key === "ArrowRight" && index < LENGTH - 1) {
      inputs.current[index + 1].focus();
    }
  };

  return (
    <div className="pin" onClick={close}>
      <div className="pin__panel" onClick={(e) => e.stopPropagation()}>
        <div className="pin__label">{t("pin.enterAccessCode")}</div>
        <div className={`pin__code ${isNope ? "pin__code--nope" : ""}`}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              aria-label={`${i + 1}`}
            />
          ))}
        </div>
        <div className="pin__status">{isNope ? t("pin.nope") : " "}</div>
      </div>
    </div>
  );
});
