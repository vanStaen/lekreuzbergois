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

// A salon hang: an ivory wall of prints. Every print leans gently with the
// cursor (--mx / --my); the one under the cursor tilts toward it, lifts off
// the wall and catches the light.
export const Gallery = observer(() => {
  const { t } = useTranslation();
  const [showOverlay, setShowOverlay] = useState(false);
  const [hovering, setHovering] = useState(false);
  const cursorRef = useRef(null);
  const wallRef = useRef(null);
  const pictures = pictureStore.getVisiblePictures();
  const [columnCount, setColumnCount] = useState(window.innerWidth > 1200 ? 4 : 3);
  const years = pictures.map((p) => p.year);

  useEffect(() => {
    const onMove = (e) => {
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    const onResize = () => setColumnCount(window.innerWidth > 1200 ? 4 : 3);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Distribute round-robin so numbers read left-to-right, row by row.
  const columns = Array.from({ length: columnCount }, () => []);
  pictures.forEach((picture, i) => columns[i % columnCount].push([picture, i]));

  // Fade prints in as they enter the viewport.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    wallRef.current &&
      wallRef.current.querySelectorAll(".salon__print").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pictures.length, columnCount]);

  const onPrintMove = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tx", (x - 0.5).toFixed(3));
    el.style.setProperty("--ty", (y - 0.5).toFixed(3));
    el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };
  const onPrintLeave = (e) => {
    e.currentTarget.style.setProperty("--tx", 0);
    e.currentTarget.style.setProperty("--ty", 0);
    setHovering(false);
  };

  const open = (id) => {
    pictureStore.setSelectedPicture(id);
    setShowOverlay(true);
    setHovering(false);
  };

  return (
    <div className="salon">
      <div
        ref={cursorRef}
        className={`salon__cursor ${hovering ? "is-big" : ""} ${showOverlay ? "is-hidden" : ""}`}
        aria-hidden="true"
      >
        <span>{t("gallery.open")}</span>
      </div>

      <header className="salon__top">
        <SocialLinks />
        <LanguageSwitch />
      </header>

      <section className="salon__hero">
        <h1 className="salon__wordmark">
          <span className="salon__le">le</span>
          <span className="salon__name">Kreuzbergois</span>
        </h1>
        <div className="salon__meta">
          <span className="salon__desc">
            {pageStore.showSensiblePictures ? "Sexiest photographer" : "Boring photographer"}
          </span>
          <span>
            {t("gallery.photographs")} · Berlin · {Math.min(...years)}–{Math.max(...years)}
          </span>
          <span>N° 01–{pad(pictures.length)}</span>
          <QuietToggle />
        </div>
      </section>

      <section className="salon__wall" ref={wallRef}>
        {columns.map((column, c) => (
          <div className="salon__column" key={c} style={{ "--c": c }}>
            {column.map(([picture, i]) => (
              <figure
                key={picture.id}
                className="salon__print"
                onPointerMove={onPrintMove}
                onPointerEnter={() => setHovering(true)}
                onPointerLeave={onPrintLeave}
                onClick={() => open(picture.id)}
              >
                <div className="salon__frame">
                  <img src={thumbUrl(picture)} alt={picture.desc} draggable="false" />
                  <div className="salon__glare" />
                </div>
                <figcaption>
                  <span className="salon__num">N°{pad(i + 1)}</span>
                  <span className="salon__title">{picture.desc}</span>
                  <span className="salon__year">{picture.year}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </section>

      <footer className="salon__footer">
        <a className="salon__write" href="mailto:info@lekreuzbergois.com">
          Pose for me<span>.</span>
        </a>
        <div className="salon__footerRow">
          <span>le Kreuzbergois — Berlin</span>
          <SocialLinks />
        </div>
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} />}
    </div>
  );
});
