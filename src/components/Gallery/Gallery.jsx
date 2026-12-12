import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";
import { pictureStore } from "../../store/pictureStore";
import { thumbUrl, thumbSize } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { Header } from "../Header/Header";
import { QuietToggle } from "../QuietToggle/QuietToggle";
import { SwipeHint } from "../SwipeHint/SwipeHint";
import { isMobileOrTabletCheck } from "../../helpers/checkMobileTablet";

import "./Gallery.less";

const pad = (n) => String(n).padStart(2, "0");
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// a horizontal swipe longer than this (px) moves to the next / previous picture
const SWIPE_THRESHOLD = 30;

// once a visitor has swiped successfully, the swipe hint never shows again
const SWIPE_HINT_DELAY = 5000;
const SWIPE_HINT_KEY = "lekreuzbergois.swipeHintDone";

const readSwipeHintDone = () => {
  try {
    return window.localStorage.getItem(SWIPE_HINT_KEY) === "1";
  } catch (e) {
    return false;
  }
};

const storeSwipeHintDone = () => {
  try {
    window.localStorage.setItem(SWIPE_HINT_KEY, "1");
  } catch (e) {
    // storage unavailable (private mode): hint just stays hidden this visit
  }
};

const isTouchDevice = () =>
  isMobileOrTabletCheck() ||
  (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

// Horizontal film strip. Every picture keeps its own proportions (fixed
// height, natural width) and stays parallel to the screen: depth comes only
// from translateZ plus a perspective origin that follows the cursor, so the
// pictures are scaled and shifted by the 3D, never skewed.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  const pictures = pictureStore.getVisiblePictures();
  const trackRef = useRef(null);
  const cardsRef = useRef([]);
  // centres[i]: x of card i's centre inside the track
  const state = useRef({ target: 0, current: 0, centres: [], avg: 1 });
  const drag = useRef({ down: false, x: 0, dx: 0, start: 0, startIndex: 0, moved: 0, touch: false });
  const [isTouch] = useState(isTouchDevice);
  const [swipeHintDone, setSwipeHintDone] = useState(readSwipeHintDone);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [lastActivity, setLastActivity] = useState(0);
  const snapTimer = useRef(null);
  const activeRef = useRef(0);
  const activeIdRef = useRef(null);

  const bounds = () => {
    const c = state.current.centres;
    return [c[0] || 0, c[c.length - 1] || 0];
  };

  const nearestIndex = (x) => {
    const c = state.current.centres;
    let best = 0;
    c.forEach((v, i) => {
      if (Math.abs(v - x) < Math.abs(c[best] - x)) best = i;
    });
    return best;
  };

  const measure = () => {
    const s = state.current;
    const wasIndex = nearestIndex(s.target);
    const hadCentres = s.centres.length > 0;
    s.centres = cardsRef.current
      .filter(Boolean)
      .map((card) => card.offsetLeft + card.offsetWidth / 2);
    const [min, max] = bounds();
    s.avg = s.centres.length > 1 ? (max - min) / (s.centres.length - 1) : 1;
    // keep the same picture centred while widths settle (images loading)
    const keep = hadCentres ? s.centres[wasIndex] : min;
    if (keep !== undefined) {
      const delta = keep - s.target;
      s.target += delta;
      s.current += delta;
    }
  };

  // dir: direction of the last wheel movement, so that even a single small
  // wheel notch commits to the next / previous picture instead of bouncing back
  const snap = (dir = 0) => {
    const s = state.current;
    let index = nearestIndex(s.target);
    const c = s.centres;
    if (dir > 0 && c[index] < s.target - 2) index += 1;
    if (dir < 0 && c[index] > s.target + 2) index -= 1;
    index = clamp(index, 0, c.length - 1);
    s.target = c[index] || 0;
  };

  const goTo = (index) => {
    clearTimeout(snapTimer.current);
    const c = state.current.centres;
    const i = clamp(index, 0, c.length - 1);
    if (c[i] !== undefined) state.current.target = c[i];
  };

  useLayoutEffect(() => {
    cardsRef.current = cardsRef.current.slice(0, pictures.length);
    const s = state.current;
    s.centres = [];
    measure();
    // keep the picture that was centred in the middle when the list changes
    const index = pictures.findIndex((p) => p.id === activeIdRef.current);
    if (index >= 0 && s.centres[index] !== undefined) {
      s.target = s.current = s.centres[index];
    }
  }, [pictures.length]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const s = state.current;
      s.current += (s.target - s.current) * 0.085;
      if (Math.abs(s.target - s.current) < 0.05) s.current = s.target;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${(
          window.innerWidth / 2 - s.current
        ).toFixed(2)}px,0,0)`;
      }
      s.centres.forEach((centre, i) => {
        const card = cardsRef.current[i];
        if (!card) return;
        const ad = Math.min(Math.abs(centre - s.current) / s.avg, 3);
        const f = Math.min(ad, 1);
        card.style.setProperty("--ad", ad.toFixed(3));
        card.style.setProperty(
          "--filter",
          `grayscale(${(f * 100).toFixed(1)}%) brightness(${(1 - f * 0.45).toFixed(3)})`
        );
      });
      const nearest = nearestIndex(s.current);
      if (nearest !== activeRef.current) {
        activeRef.current = nearest;
        setActive(nearest);
      }
      const visible = pictureStore.getVisiblePictures();
      if (visible[nearest] && s.centres.length === visible.length) {
        activeIdRef.current = visible[nearest].id;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (showOverlay) return;
    const onWheel = (e) => {
      e.preventDefault();
      const s = state.current;
      const [min, max] = bounds();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      s.target = clamp(s.target + delta * 1.1, min, max);
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(() => snap(Math.sign(delta)), 160);
    };
    const onKey = (e) => {
      if (pageStore.showPinInput) return;
      const at = nearestIndex(state.current.target);
      if (e.key === "ArrowRight") goTo(at + 1);
      if (e.key === "ArrowLeft") goTo(at - 1);
      if (e.key === "Enter") open(activeRef.current);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [showOverlay, pictures.length]);

  // show the swipe hint after a few seconds without any touch;
  // any interaction hides it and restarts the countdown
  useEffect(() => {
    if (!isTouch || swipeHintDone || showOverlay) return;
    const timer = setTimeout(() => setShowSwipeHint(true), SWIPE_HINT_DELAY);
    return () => clearTimeout(timer);
  }, [isTouch, swipeHintDone, showOverlay, lastActivity]);

  const onPointerDown = (e) => {
    if (isTouch && !swipeHintDone) {
      setShowSwipeHint(false);
      setLastActivity(Date.now());
    }
    if (e.button !== 0) return;
    const start = state.current.target;
    drag.current = {
      down: true,
      x: e.clientX,
      dx: 0,
      start,
      startIndex: nearestIndex(start),
      moved: 0,
      touch: e.pointerType !== "mouse",
    };
    clearTimeout(snapTimer.current);
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g.down) return;
    const dx = e.clientX - g.x;
    g.dx = dx;
    g.moved = Math.max(g.moved, Math.abs(dx));
    if (g.moved > 4) document.body.classList.add("is-dragging");
    const [min, max] = bounds();
    // a finger drags the strip 1:1, a mouse a bit faster
    const speed = g.touch ? 1 : 1.6;
    state.current.target = clamp(g.start - dx * speed, min - 80, max + 80);
  };
  const onPointerUp = () => {
    const g = drag.current;
    if (!g.down) return;
    g.down = false;
    document.body.classList.remove("is-dragging");
    // swipe: a short flick left / right commits to the next / previous picture
    if (g.touch && Math.abs(g.dx) > SWIPE_THRESHOLD) {
      goTo(g.startIndex + (g.dx < 0 ? 1 : -1));
      if (!swipeHintDone) {
        storeSwipeHintDone();
        setSwipeHintDone(true);
        setShowSwipeHint(false);
      }
    } else {
      snap();
    }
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
      onPointerCancel={onPointerUp}
    >
      <div className="noir__grain" aria-hidden="true" />
      <Header />

      <div className="noir__stage">
        <div className="noir__track" ref={trackRef}>
          {pictures.map((picture, i) => (
            <div
              key={picture.id}
              ref={(el) => (cardsRef.current[i] = el)}
              className={`noir__card ${i === active ? "is-active" : ""}`}
              style={{
                // full screen height, unless the picture is so wide that it
                // would not fit the screen width at that height
                height: `min(var(--cardH), ${(
                  (92 * thumbSize(picture)[1]) /
                  thumbSize(picture)[0]
                ).toFixed(2)}vw)`,
              }}
              onClick={() => onCardClick(i)}
            >
              <div className="noir__cardInner">
                <img
                  src={thumbUrl(picture)}
                  alt={picture.desc}
                  width={thumbSize(picture)[0]}
                  height={thumbSize(picture)[1]}
                  draggable="false"
                  onLoad={measure}
                />
                <div className="noir__sheen" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {isTouch && !swipeHintDone && <SwipeHint visible={showSwipeHint && !showOverlay} />}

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
          <div className="noir__hint">{t(isTouch ? "gallery.swipe" : "gallery.drag")}</div>
        </div>

        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} isMobile={isTouch} />}
    </div>
  );
});
