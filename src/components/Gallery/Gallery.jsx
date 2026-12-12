import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";
import { pictureStore } from "../../store/pictureStore";
import { thumbUrl } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { Header } from "../Header/Header";
import { QuietToggle } from "../QuietToggle/QuietToggle";

import "./Gallery.less";

const pad = (n) => String(n).padStart(2, "0");
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// Horizontal film strip. Scroll position is eased in a rAF loop; every card
// is rotated / pushed back in 3D according to its distance from the centre,
// and the whole stage leans toward the cursor (via --mx / --my).
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  const pictures = pictureStore.getVisiblePictures();
  const trackRef = useRef(null);
  const cardsRef = useRef([]);
  const state = useRef({ target: 0, current: 0, step: 1, max: 0 });
  const drag = useRef({ down: false, x: 0, start: 0, moved: 0 });
  const snapTimer = useRef(null);
  const activeRef = useRef(0);

  const measure = () => {
    const first = cardsRef.current[0];
    const second = cardsRef.current[1];
    if (!first) return;
    const step = second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
    state.current.step = step;
    state.current.max = step * (pictures.length - 1);
    state.current.target = clamp(state.current.target, 0, state.current.max);
  };

  const snap = () => {
    const s = state.current;
    s.target = clamp(Math.round(s.target / s.step) * s.step, 0, s.max);
  };

  const goTo = (index) => {
    clearTimeout(snapTimer.current);
    state.current.target = clamp(index, 0, pictures.length - 1) * state.current.step;
  };

  useLayoutEffect(() => {
    cardsRef.current = cardsRef.current.slice(0, pictures.length);
    measure();
    snap();
  }, [pictures.length]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const s = state.current;
      s.current += (s.target - s.current) * 0.085;
      if (Math.abs(s.target - s.current) < 0.05) s.current = s.target;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${-s.current}px,0,0)`;
      }
      const progress = s.current / s.step;
      cardsRef.current.forEach((card, i) => {
        if (!card) return;
        const d = clamp(i - progress, -3, 3); // distance from centre, in cards
        const ad = Math.abs(d);
        card.style.setProperty("--d", d.toFixed(3));
        card.style.setProperty("--ad", ad.toFixed(3));
        const f = Math.min(ad, 1);
        card.style.setProperty(
          "--filter",
          `grayscale(${(f * 100).toFixed(1)}%) brightness(${(1 - f * 0.4).toFixed(3)})`
        );
      });
      const nearest = clamp(Math.round(progress), 0, cardsRef.current.length - 1);
      if (nearest !== activeRef.current) {
        activeRef.current = nearest;
        setActive(nearest);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (showOverlay) return;
    const onWheel = (e) => {
      e.preventDefault();
      const s = state.current;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      s.target = clamp(s.target + delta * 1.1, 0, s.max);
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(snap, 180);
    };
    const onKey = (e) => {
      if (pageStore.showPinInput) return;
      if (e.key === "ArrowRight") goTo(activeRef.current + 1);
      if (e.key === "ArrowLeft") goTo(activeRef.current - 1);
      if (e.key === "Enter") open(activeRef.current);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [showOverlay, pictures.length]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    drag.current = { down: true, x: e.clientX, start: state.current.target, moved: 0 };
    clearTimeout(snapTimer.current);
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g.down) return;
    const dx = e.clientX - g.x;
    g.moved = Math.max(g.moved, Math.abs(dx));
    if (g.moved > 4) document.body.classList.add("is-dragging");
    state.current.target = clamp(g.start - dx * 1.6, -80, state.current.max + 80);
  };
  const onPointerUp = () => {
    if (!drag.current.down) return;
    drag.current.down = false;
    document.body.classList.remove("is-dragging");
    snap();
  };

  const open = (index) => {
    const picture = pictures[index];
    if (!picture) return;
    pictureStore.setSelectedPicture(picture.id);
    setShowOverlay(true);
  };

  const onCardClick = (index) => {
    if (drag.current.moved > 4) return;
    if (index === activeRef.current) open(index);
    else goTo(index);
  };

  const current = pictures[active] || pictures[0];

  return (
    <div
      className="noir"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <div className="noir__grain" aria-hidden="true" />
      <Header />

      <div className="noir__ghost" aria-hidden="true">
        <span key={current && current.id}>{current && current.desc}</span>
      </div>

      <div className="noir__stage">
        <div className="noir__track" ref={trackRef}>
          {pictures.map((picture, i) => (
            <div
              key={picture.id}
              ref={(el) => (cardsRef.current[i] = el)}
              className={`noir__card ${i === active ? "is-active" : ""}`}
              onClick={() => onCardClick(i)}
            >
              <div className="noir__cardInner">
                <img src={thumbUrl(picture)} alt={picture.desc} draggable="false" />
                <div className="noir__sheen" />
              </div>
            </div>
          ))}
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
          <div
            className="noir__progressBar"
            style={{
              transform: `scaleX(${pictures.length > 1 ? active / (pictures.length - 1) : 1})`,
            }}
          />
          <div className="noir__hint">{t("gallery.drag")}</div>
        </div>

        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} />}
    </div>
  );
});
