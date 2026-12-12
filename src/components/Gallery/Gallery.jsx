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

// Where each picture hangs in the corridor (repeats): offsets in vw / vh.
const LAYOUT = [
  { x: -6, y: 0 },
  { x: 24, y: -7 },
  { x: -22, y: 6 },
  { x: 18, y: 8 },
  { x: -26, y: -6 },
  { x: 22, y: 4 },
  { x: -14, y: -8 },
];
// The camera only partly re-centres on the picture in front, so the front
// picture sits a little off-centre and the corridor stays visible beside it.
const FOLLOW = 0.6;
const GAP = 1150; // px of depth between two pictures
const AHEAD = 6; // pictures visible down the corridor

// A corridor: pictures hang one behind the other in depth, each in its
// original proportions and parallel to the screen. Scrolling moves the
// camera forward (and glides it sideways to face the next picture); the
// cursor moves the viewpoint, so depth reads as parallax, never as skew.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  const pictures = pictureStore.getVisiblePictures();
  const worldRef = useRef(null);
  const itemsRef = useRef([]);
  const cam = useRef({ target: 0, current: 0 });
  const drag = useRef({ down: false, x: 0, y: 0, start: 0, moved: 0 });
  const snapTimer = useRef(null);
  const activeRef = useRef(0);
  const activeIdRef = useRef(null);
  const countRef = useRef(pictures.length);
  countRef.current = pictures.length;

  const maxIndex = () => Math.max(countRef.current - 1, 0);
  // dir: direction of the last wheel movement, so that even a single small
  // wheel notch commits to the next / previous picture instead of bouncing back
  const snap = (dir = 0) => {
    const t = cam.current.target;
    const index = dir > 0 ? Math.ceil(t - 0.05) : dir < 0 ? Math.floor(t + 0.05) : Math.round(t);
    cam.current.target = clamp(index, 0, maxIndex());
  };
  const goTo = (index) => {
    clearTimeout(snapTimer.current);
    cam.current.target = clamp(index, 0, maxIndex());
  };

  useLayoutEffect(() => {
    itemsRef.current = itemsRef.current.slice(0, pictures.length);
    // keep the picture in front when the list changes
    const index = pictures.findIndex((p) => p.id === activeIdRef.current);
    const c = cam.current;
    c.target = c.current = index >= 0 ? index : clamp(Math.round(c.target), 0, maxIndex());
  }, [pictures.length]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const c = cam.current;
      c.current += (c.target - c.current) * 0.075;
      if (Math.abs(c.target - c.current) < 0.0005) c.current = c.target;
      const p = c.current;

      // glide sideways between the two pictures we are travelling between
      const i0 = Math.floor(p);
      const k = p - i0;
      const a = LAYOUT[i0 % LAYOUT.length];
      const b = LAYOUT[(i0 + 1) % LAYOUT.length];
      const ease = k * k * (3 - 2 * k);
      const camX = (a.x + (b.x - a.x) * ease) * FOLLOW;
      const camY = (a.y + (b.y - a.y) * ease) * FOLLOW;
      if (worldRef.current) {
        worldRef.current.style.transform = `translate3d(${-camX}vw, ${-camY}vh, ${(
          p * GAP
        ).toFixed(1)}px)`;
      }

      itemsRef.current.forEach((item, i) => {
        if (!item) return;
        const d = i - p; // > 0: further down the corridor, < 0: behind us
        let opacity;
        if (d < 0) opacity = clamp(1 + d * 2.2, 0, 1); // fade as we pass it
        else opacity = clamp(1 - (d - 1) * (1 / AHEAD), 0, 1);
        const f = clamp(Math.abs(d), 0, 1);
        item.style.opacity = opacity.toFixed(3);
        item.style.visibility = opacity < 0.01 ? "hidden" : "visible";
        item.style.setProperty(
          "--filter",
          `grayscale(${(f * 100).toFixed(1)}%) brightness(${(1 - f * 0.5).toFixed(3)})`
        );
      });

      const nearest = clamp(Math.round(p), 0, maxIndex());
      if (nearest !== activeRef.current) {
        activeRef.current = nearest;
        setActive(nearest);
      }
      const visible = pictureStore.getVisiblePictures();
      if (visible[nearest]) activeIdRef.current = visible[nearest].id;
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
      cam.current.target = clamp(cam.current.target + delta / 520, -0.3, maxIndex() + 0.3);
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(() => snap(Math.sign(delta)), 160);
    };
    const onKey = (e) => {
      if (pageStore.showPinInput) return;
      const at = Math.round(cam.current.target);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") goTo(at + 1);
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") goTo(at - 1);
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
    drag.current = { down: true, x: e.clientX, y: e.clientY, start: cam.current.target, moved: 0 };
    clearTimeout(snapTimer.current);
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g.down) return;
    // drag up or left to walk forward
    const delta = g.x - e.clientX + (g.y - e.clientY);
    g.moved = Math.max(g.moved, Math.abs(delta));
    if (g.moved > 4) document.body.classList.add("is-dragging");
    cam.current.target = clamp(g.start + delta / 300, -0.3, maxIndex() + 0.3);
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

  const onItemClick = (index) => {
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

      <div className="noir__world" ref={worldRef}>
        {pictures.map((picture, i) => {
          const { x, y } = LAYOUT[i % LAYOUT.length];
          const [w, h] = thumbSize(picture);
          return (
            <div
              key={picture.id}
              ref={(el) => (itemsRef.current[i] = el)}
              className={`noir__item ${i === active ? "is-active" : ""}`}
              style={{
                // fit inside a 38vw x 58vh box, keeping the original ratio
                width: `min(38vw, ${((58 * w) / h).toFixed(2)}vh)`,
                aspectRatio: `${w} / ${h}`,
                transform: `translate3d(calc(-50% + ${x}vw), calc(-50% + ${y}vh), ${-i * GAP}px)`,
              }}
              onClick={() => onItemClick(i)}
            >
              <img src={thumbUrl(picture)} alt={picture.desc} draggable="false" />
              <div className="noir__sheen" />
            </div>
          );
        })}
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
