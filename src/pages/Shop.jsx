import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import { Header } from "../components/Header/Header";

import "./Shop.less";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const COLORS = ["black", "white"];
const PRICE = 35;
const CONTACT = "info@lekreuzbergois.com";

// Tee, front view, with the "le Kreuzbergois" mark across the chest.
// The colour is a modifier class: see .tee--black / .tee--white in Shop.less.
const TeeShirt = ({ color, label }) => (
  <svg
    className={`tee tee--${color}`}
    viewBox="0 0 400 440"
    role="img"
    aria-label={label}
  >
    <defs>
      <linearGradient id="teeShade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity="0.35" />
        <stop offset="0.25" stopColor="#000" stopOpacity="0" />
        <stop offset="0.75" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.35" />
      </linearGradient>
    </defs>
    <path
      className="tee__body"
      d="M140 20 C160 44 240 44 260 20 L340 50 L392 130 L330 162 L318 142 L318 425 L82 425 L82 142 L70 162 L8 130 L60 50 Z"
    />
    <path
      d="M140 20 C160 44 240 44 260 20 L340 50 L392 130 L330 162 L318 142 L318 425 L82 425 L82 142 L70 162 L8 130 L60 50 Z"
      className="tee__shade"
      fill="url(#teeShade)"
    />
    <path className="tee__seam" d="M140 20 C160 52 240 52 260 20" />
    <path className="tee__seam" d="M82 142 L82 100 M318 142 L318 100" />
    <path className="tee__seam" d="M14 122 L66 150 M386 122 L334 150" />
    <text className="tee__logo" x="200" y="168" textAnchor="middle">
      <tspan className="tee__le">le</tspan>
      <tspan dx="3">Kreuzbergois</tspan>
    </text>
  </svg>
);

export const Shop = () => {
  const { t } = useTranslation();
  const [color, setColor] = useState("black");
  const [size, setSize] = useState(null);
  const colorName = t(`shop.colors.${color}`);
  const [needSize, setNeedSize] = useState(false);

  const order = () => {
    if (!size) {
      setNeedSize(true);
      return;
    }
    const subject = `${t("shop.orderSubject")} – ${t(
      "shop.product"
    )} (${colorName}, ${size})`;
    const body = t("shop.orderBody", { color: colorName, size });
    window.location.href = `mailto:${CONTACT}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="shop">
      <Header />
      <main className="shop__main">
        <div className="shop__visual">
          <TeeShirt
            color={color}
            label={t("shop.teeAlt", { color: colorName })}
          />
        </div>

        <section className="shop__info">
          <div className="shop__kicker">{t("shop.title")} · 01</div>
          <h1 className="shop__name">{t("shop.product")}</h1>
          <div className="shop__price">{PRICE} €</div>
          <p className="shop__desc">{t("shop.description")}</p>

          <div className="shop__label">
            {t("shop.color")} <span className="shop__value">{colorName}</span>
          </div>
          <div
            className="shop__colors"
            role="radiogroup"
            aria-label={t("shop.color")}
          >
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={t(`shop.colors.${c}`)}
                title={t(`shop.colors.${c}`)}
                className={`shop__swatch shop__swatch--${c} ${
                  color === c ? "is-active" : ""
                }`}
                onClick={() => setColor(c)}
              />
            ))}
          </div>

          <div className="shop__label">
            {t("shop.size")}
            {needSize && !size && (
              <span className="shop__warn">{t("shop.chooseSize")}</span>
            )}
          </div>
          <div
            className="shop__sizes"
            role="radiogroup"
            aria-label={t("shop.size")}
          >
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                className={size === s ? "is-active" : ""}
                onClick={() => setSize(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <button type="button" className="shop__order" onClick={order}>
            {t("shop.order")}
          </button>
          <p className="shop__note">{t("shop.note")}</p>
        </section>
      </main>
    </div>
  );
};
