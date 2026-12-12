import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";
import { pictureStore } from "../../store/pictureStore";
import { thumbUrl, thumbSize } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { Header } from "../Header/Header";
import { QuietToggle } from "../QuietToggle/QuietToggle";

import "./Gallery.less";

const pad = (n) => String(n).padStart(2, "0");
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// Depth / horizontal offset rhythm of the column (repeats).
const RHYTHM = [
  { x: -11, z: 0 },
  { x: 12, z: -260 },
  { x: -4, z: -120 },
  { x: 9, z: -40 },
  { x: -13, z: -200 },
];
const PERSPECTIVE = 1200;

// A vertical column of pictures in their original proportions. Each one sits
// at its own depth in a scrolling 3D space (scaled back to its true size), so
// scrolling and moving the cursor produce parallax between them — but every
// picture stays parallel to the screen and is never distorted.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  const pictures = pictureStore.getVisiblePictures();
  const scrollRef = useRef(null);
  const itemsRef = useRef([]);
  const activeRef = useRef(0);
  const activeIdRef = useRef(null);

  const scrollToIndex = (index, behavior = "smooth") => {
    const el = itemsRef.current[clamp(index, 0, pictures.length - 1)];
    el && el.scrollIntoView({ block: "center", behavior });
  };

  useLayoutEffect(() => {
    itemsRef.current = itemsRef.current.slice(0, pictures.length);
    // keep the picture that was in focus when the list changes
    const index = pictures.findIndex((p) => p.id === activeIdRef.current);
    if (index >= 0) scrollToIndex(index, "auto");
  }, [pictures.length]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const scroller = scrollRef.current;
      if (scroller) {
        const mid = window.innerHeight / 2;
        let best = 0;
        let bestDist = Infinity;
        itemsRef.current.forEach((item, i) => {
          if (!item) return;
          const r = item.getBoundingClientRect();
          const dist = Math.abs(r.top + r.height / 2 - mid);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
          const f = clamp(dist / (window.innerHeight * 0.55), 0, 1);
          item.style.setProperty(
            "--filter",
            `grayscale(${(f * 100).toFixed(1)}%) brightness(${(1 - f * 0.45).toFixed(3)})`
          );
        });
        if (best !== activeRef.current) {
          activeRef.current = best;
          setActive(best);
        }
        const visible = pictureStore.getVisiblePictures();
        if (visible[best]) activeIdRef.current = visible[best].id;
        const max = scroller.scrollHeight - scroller.clientHeight;
        const p = max > 0 ? scroller.scrollTop / max : 0;
        setProgress((prev) => (Math.abs(prev - p) > 0.002 ? p : prev));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (showOverlay) return;
    const onKey = (e) => {
      if (pageStore.showPinInput) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        scrollToIndex(activeRef.current + 1);
      }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        scrollToIndex(activeRef.current - 1);
      }
      if (e.key === "Enter") open(activeRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showOverlay, pictures.length]);

  const open = (index) => {
    const picture = pictures[index];
    if (!picture) return;
    pictureStore.setSelectedPicture(picture.id);
    setShowOverlay(true);
  };

  const onItemClick = (index) => {
    if (index === activeRef.current) open(index);
    else scrollToIndex(index);
  };

  const current = pictures[active] || pictures[0];

  return (
    <div className="noir">
      <div className="noir__grain" aria-hidden="true" />
      <Header />

      <div className="noir__ghost" aria-hidden="true">
        <span key={current && current.id}>{current && current.desc}</span>
      </div>

      <div className="noir__scroll" ref={scrollRef} style={{ perspective: `${PERSPECTIVE}px` }}>
        <div className="noir__column">
          {pictures.map((picture, i) => {
            const { x, z } = RHYTHM[i % RHYTHM.length];
            // scale back up so depth changes parallax, not apparent size
            const scale = (PERSPECTIVE - z) / PERSPECTIVE;
            return (
              <figure
                key={picture.id}
                ref={(el) => (itemsRef.current[i] = el)}
                className={`noir__item ${i === active ? "is-active" : ""} ${
                  x < 0 ? "is-left" : "is-right"
                }`}
                style={{
                  transform: `translate3d(${x}vw, 0, ${z}px) scale(${scale.toFixed(4)})`,
                }}
                onClick={() => onItemClick(i)}
              >
                <div className="noir__frame">
                  <img
                    src={thumbUrl(picture)}
                    alt={picture.desc}
                    width={thumbSize(picture)[0]}
                    height={thumbSize(picture)[1]}
                    draggable="false"
                  />
                  <div className="noir__sheen" />
                </div>
                <figcaption className="noir__num">{pad(i + 1)}</figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      <footer className="noir__footer">
        <div className="noir__counter">
          <span className="noir__counterNow">{pad(active + 1)}</span>
          <span className="noir__counterTotal">/ {pad(pictures.length)}</span>
        </div>

        <div className="noir__meta">
          <div className="noir__metaTitle">{current && current.desc}</div>
          <div className="noir__metaYear">
            {current && current.year}
            <span className="noir__metaSep" />
            <button className="noir__open" onClick={() => open(active)}>
              {t("gallery.open")}
            </button>
          </div>
        </div>

        <div className="noir__progress">
          <div className="noir__progressBar" style={{ transform: `scaleX(${progress})` }} />
          <div className="noir__hint">{t("gallery.scroll")}</div>
        </div>

        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} />}
    </div>
  );
});
