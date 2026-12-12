import React, { useState, useRef, useEffect } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";
import { pictureStore } from "../../store/pictureStore";
import { thumbUrl } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { LanguageSwitch } from "../Header/LanguageSwitch";
import { SocialLinks } from "../Header/SocialLinks";
import { QuietToggle } from "../QuietToggle/QuietToggle";

import "./Gallery.less";

const pad = (n) => String(n).padStart(2, "0");
const mod = (n, m) => ((n % m) + m) % m;
const MAX_RADIUS_VW = 58;

// The peep show: pictures hang on a ring that turns in 3D around the viewer's
// line of sight. Drag, scroll or use the arrows to turn it; the cursor tilts
// the ring and carries a spotlight through the dark room.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [front, setFront] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  const pictures = pictureStore.getVisiblePictures();
  const count = pictures.length;
  const step = 360 / count;

  // Card size shrinks when the ring gets crowded so the radius stays sane.
  const cardW = Math.min(16, (2 * Math.PI * MAX_RADIUS_VW) / (count * 1.18));
  const radius = (cardW * 1.18 * count) / (2 * Math.PI);

  const sceneRef = useRef(null);
  const cardsRef = useRef([]);
  const rot = useRef({ target: 0, current: 0 });
  const drag = useRef({ down: false, x: 0, start: 0, moved: 0 });
  const snapTimer = useRef(null);
  const frontRef = useRef(0);
  const stepRef = useRef(step);
  stepRef.current = step;

  const snap = () => {
    const s = stepRef.current;
    rot.current.target = Math.round(rot.current.target / s) * s;
  };

  const turnTo = (index) => {
    const s = stepRef.current;
    const n = cardsRef.current.length;
    const currentIndex = -rot.current.target / s;
    let diff = mod(index - currentIndex, n);
    if (diff > n / 2) diff -= n;
    rot.current.target = -(currentIndex + diff) * s;
  };

  useEffect(() => {
    cardsRef.current = cardsRef.current.slice(0, count);
    snap();
  }, [count]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const r = rot.current;
      r.current += (r.target - r.current) * 0.07;
      if (Math.abs(r.target - r.current) < 0.01) r.current = r.target;
      if (sceneRef.current) sceneRef.current.style.setProperty("--rot", r.current.toFixed(3));

      const s = stepRef.current;
      const n = cardsRef.current.length;
      cardsRef.current.forEach((card, i) => {
        if (!card) return;
        const rel = (mod(i * s + r.current + 180, 360) - 180) * (Math.PI / 180);
        const f = Math.cos(rel); // 1 = facing us, -1 = back of the ring
        const lit = Math.max(f, 0);
        card.style.setProperty(
          "--filter",
          `brightness(${(0.12 + 0.88 * Math.pow(lit, 3)).toFixed(3)}) grayscale(${((1 - Math.pow(lit, 6)) * 100).toFixed(1)}%)`
        );
        card.style.zIndex = Math.round((f + 1) * 100);
      });
      const nearest = mod(Math.round(-r.current / s), n || 1);
      if (nearest !== frontRef.current) {
        frontRef.current = nearest;
        setFront(nearest);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (showOverlay) return;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      rot.current.target -= delta * 0.12;
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(snap, 200);
    };
    const onKey = (e) => {
      if (pageStore.showPinInput) return;
      if (e.key === "ArrowRight") turnTo(frontRef.current + 1);
      if (e.key === "ArrowLeft") turnTo(frontRef.current - 1);
      if (e.key === "Enter") open(frontRef.current);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [showOverlay, count]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    drag.current = { down: true, x: e.clientX, start: rot.current.target, moved: 0 };
    clearTimeout(snapTimer.current);
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g.down) return;
    const dx = e.clientX - g.x;
    g.moved = Math.max(g.moved, Math.abs(dx));
    if (g.moved > 4) document.body.classList.add("is-dragging");
    rot.current.target = g.start + (dx / window.innerWidth) * 160;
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
    if (index === frontRef.current) open(index);
    else turnTo(index);
  };

  const current = pictures[front] || pictures[0];
  const titleSize = current ? Math.min(10.5, 150 / Math.max(current.desc.length, 1)) : 10;

  return (
    <div
      className="peep"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      style={{ "--cardW": `${cardW}vw`, "--radius": `${radius}vw` }}
    >
      <div className="peep__floor" aria-hidden="true" />

      <div className="peep__scene" ref={sceneRef}>
        {pictures.map((picture, i) => (
          <div
            key={picture.id}
            ref={(el) => (cardsRef.current[i] = el)}
            className={`peep__card ${i === front ? "is-front" : ""}`}
            style={{ "--angle": `${i * step}deg` }}
            onClick={() => onCardClick(i)}
          >
            <img src={thumbUrl(picture)} alt={picture.desc} draggable="false" />
          </div>
        ))}
      </div>

      <div className="peep__spot" aria-hidden="true" />

      <header className="peep__header">
        <div className="peep__brand">
          <div className="peep__mark">le Kreuzbergois</div>
          <div className="peep__desc">
            {pageStore.showSensiblePictures ? "Sexiest photographer" : "Boring photographer"}
          </div>
        </div>
        <div className="peep__links">
          <SocialLinks />
          <LanguageSwitch />
        </div>
      </header>

      <footer className="peep__footer">
        <h2 className="peep__title" style={{ fontSize: `${titleSize}vw` }}>
          <span key={current && current.id}>{current && current.desc}</span>
        </h2>
        <div className="peep__info">
          <div>
            N°{pad(front + 1)}<i>/{pad(count)}</i>
          </div>
          <div>{current && current.year}</div>
          <button className="peep__open" onClick={() => open(front)}>
            [ {t("gallery.open")} ]
          </button>
          <div className="peep__hint">⟵ {t("gallery.drag")} ⟶</div>
        </div>
        <div className="peep__quiet">
          <QuietToggle />
        </div>
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} />}
    </div>
  );
});
