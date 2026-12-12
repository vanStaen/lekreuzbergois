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

const DOLLY = 320; // px the viewer steps back while walking between pictures
const EYE = 0.44; // eye line, as a fraction of the viewport height

// Hang the pictures on one wall: each fits a box at its own proportions,
// centred on the eye line, with room for a label and generous spacing.
const hang = (pictures, vw, vh) => {
  const boxW = vw * 0.34;
  const boxH = vh * 0.5;
  const gap = Math.max(vw * 0.26, 360);
  let x = 0;
  return pictures.map((picture, i) => {
    const [w, h] = thumbSize(picture);
    const r = w / h;
    const H = Math.min(boxH, boxW / r);
    const W = H * r;
    if (i > 0) x += W / 2;
    const piece = { W, H, cx: x };
    x += W / 2 + gap;
    return piece;
  });
};

// A gallery hall: the pictures hang on a long wall, each lit from above
// with a small label beside it, and the viewer walks along the wall from
// one picture to the next (stepping back a little on the way). The wall and
// the pictures stay parallel to the screen, so nothing is ever distorted;
// the cursor moves the viewpoint, which makes lamps, frames and the floor
// shift in real parallax.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);
  const [viewport, setViewport] = useState([window.innerWidth, window.innerHeight]);

  const pictures = pictureStore.getVisiblePictures();
  const layout = hang(pictures, viewport[0], viewport[1]);
  const wallEnd = layout.length ? layout[layout.length - 1].cx : 0;

  const hallRef = useRef(null);
  const piecesRef = useRef([]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const cam = useRef({ target: 0, current: 0 });
  const drag = useRef({ down: false, x: 0, start: 0, moved: 0 });
  const snapTimer = useRef(null);
  const activeRef = useRef(0);
  const activeIdRef = useRef(null);

  const maxIndex = () => Math.max(layoutRef.current.length - 1, 0);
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

  useEffect(() => {
    const onResize = () => setViewport([window.innerWidth, window.innerHeight]);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useLayoutEffect(() => {
    piecesRef.current = piecesRef.current.slice(0, pictures.length);
    // keep standing in front of the same picture when the list changes
    const index = pictures.findIndex((p) => p.id === activeIdRef.current);
    const c = cam.current;
    c.target = c.current = index >= 0 ? index : clamp(Math.round(c.target), 0, maxIndex());
  }, [pictures.length]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const c = cam.current;
      c.current += (c.target - c.current) * 0.06;
      if (Math.abs(c.target - c.current) < 0.0005) c.current = c.target;
      const p = clamp(c.current, 0, maxIndex());
      const L = layoutRef.current;

      if (L.length) {
        const i0 = Math.min(Math.floor(p), L.length - 1);
        const i1 = Math.min(i0 + 1, L.length - 1);
        const k = p - i0;
        const ease = k * k * (3 - 2 * k);
        const camX = L[i0].cx + (L[i1].cx - L[i0].cx) * ease;
        // step back from the wall mid-walk, come close again on arrival
        const overshoot = c.current - p; // rubber band at both ends
        const camZ = -DOLLY * Math.sin(Math.PI * k) - Math.abs(overshoot) * 200;
        if (hallRef.current) {
          hallRef.current.style.transform = `translate3d(${(-camX + overshoot * -160).toFixed(
            1
          )}px, 0, ${camZ.toFixed(1)}px)`;
        }
      }

      piecesRef.current.forEach((piece, i) => {
        if (!piece) return;
        const f = clamp(Math.abs(i - p), 0, 1);
        piece.style.setProperty("--lit", (1 - f).toFixed(3));
        piece.style.setProperty(
          "--filter",
          `grayscale(${(f * 100).toFixed(1)}%) brightness(${(1 - f * 0.55).toFixed(3)})`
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
    drag.current = { down: true, x: e.clientX, start: cam.current.target, moved: 0 };
    clearTimeout(snapTimer.current);
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g.down) return;
    // drag the wall: pull it left to walk right
    const delta = g.x - e.clientX;
    g.moved = Math.max(g.moved, Math.abs(delta));
    if (g.moved > 4) document.body.classList.add("is-dragging");
    cam.current.target = clamp(g.start + delta / 380, -0.3, maxIndex() + 0.3);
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

  const onPieceClick = (index) => {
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

      <div className="hall" ref={hallRef} style={{ top: `${EYE * 100}%` }}>
        <div
          className="hall__wall"
          style={{ left: -viewport[0] * 1.2, width: wallEnd + viewport[0] * 2.4 }}
        />
        <div
          className="hall__floor"
          style={{ left: -viewport[0] * 1.2, width: wallEnd + viewport[0] * 2.4 }}
        />

        {pictures.map((picture, i) => {
          const { W, H, cx } = layout[i];
          return (
            <div
              key={picture.id}
              ref={(el) => (piecesRef.current[i] = el)}
              className={`hall__piece ${i === active ? "is-active" : ""}`}
              style={{ left: cx - W / 2, top: -H / 2, width: W, height: H }}
            >
              <div className="hall__glow" />
              <div className="hall__lamp" />
              <div className="hall__frame" onClick={() => onPieceClick(i)}>
                <img src={thumbUrl(picture)} alt={picture.desc} draggable="false" />
                <div className="noir__sheen" />
              </div>
              <div className="hall__label">
                <span className="hall__labelNum">N° {pad(i + 1)}</span>
                <span className="hall__labelTitle">{picture.desc}</span>
                <span className="hall__labelYear">{picture.year}</span>
              </div>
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
