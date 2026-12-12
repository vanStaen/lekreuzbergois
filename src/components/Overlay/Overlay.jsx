import React, { useState, useEffect, useRef } from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { pictureStore } from "../../store/pictureStore.js";
import { fullUrl } from "../../helpers/images";

import "./Overlay.less";

const pad = (n) => String(n).padStart(2, "0");

export const Overlay = observer(({ setShowOverlay, isMobile }) => {
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const touchStart = useRef(null);
  const { t } = useTranslation();

  const selected = pictureStore.selectedPicture;
  const visible = pictureStore.getVisiblePictures();
  const index = visible.indexOf(selected);
  const src = selected ? fullUrl(selected) : null;

  const close = () => setShowOverlay(false);
  const browse = (next) => pictureStore.browsePicture(next);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    const onKey = (e) => {
      const key = e.key.toLowerCase();
      if (key === "arrowright" || key === "arrowdown") browse(true);
      else if (key === "arrowleft" || key === "arrowup") browse(false);
      else if (key === "escape") close();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("has-lightbox");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("has-lightbox");
    };
  }, []);

  const onTouchStart = (e) => (touchStart.current = e.targetTouches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const distance = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(distance) > 50) browse(distance > 0);
    touchStart.current = null;
  };

  const copyLink = () => {
    const link = `http://lekreuzbergois.com/picture/${selected.id}`;
    navigator.clipboard &&
      navigator.clipboard.writeText(link).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      });
  };

  if (!selected) return null;

  return (
    <div
      className={`lightbox ${isMobile ? "lightbox--mobile" : ""}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="dialog"
      aria-modal="true"
      aria-label={selected.desc}
    >
      <div className="lightbox__backdrop" onClick={close} />

      {!isMobile && (
        <>
          <button className="lightbox__nav lightbox__nav--prev" onClick={() => browse(false)}>
            <span>{t("gallery.prev")}</span>
          </button>
          <button className="lightbox__nav lightbox__nav--next" onClick={() => browse(true)}>
            <span>{t("gallery.next")}</span>
          </button>
        </>
      )}
      <button className="lightbox__close" onClick={close}>
        {t("gallery.close")}
      </button>

      <figure className="lightbox__figure">
        <div className="lightbox__frame">
          <img
            key={src}
            className={`lightbox__image ${loaded ? "is-loaded" : ""}`}
            src={src}
            alt={selected.desc}
            onLoad={() => setLoaded(true)}
            draggable="false"
          />
          {!loaded && <div className="lightbox__loading" />}
        </div>
        <figcaption className="lightbox__caption">
          <span className="lightbox__index">
            {pad(index + 1)} <i>/</i> {pad(visible.length)}
          </span>
          <span className="lightbox__title">{selected.desc}</span>
          <span className="lightbox__year">{selected.year}</span>
          <button className="lightbox__copy" onClick={copyLink}>
            {copied ? t("gallery.copied") : t("gallery.copyLink")}
          </button>
        </figcaption>
      </figure>
    </div>
  );
});
