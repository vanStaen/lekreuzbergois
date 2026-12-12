import { useEffect } from "react";

// Tracks the cursor and exposes a smoothed, normalised position (-1..1)
// as CSS custom properties on <html>: --mx, --my (and --px, --py in %).
// Everything that tilts in 3D reads those variables, so a single rAF loop
// drives the whole page.
export const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

export const usePointer = (ease = 0.08) => {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;

    const onMove = (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
    };

    const tick = () => {
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      root.style.setProperty("--mx", pointer.x.toFixed(4));
      root.style.setProperty("--my", pointer.y.toFixed(4));
      root.style.setProperty("--px", `${((pointer.x + 1) * 50).toFixed(2)}%`);
      root.style.setProperty("--py", `${((pointer.y + 1) * 50).toFixed(2)}%`);
      raf = requestAnimationFrame(tick);
    };

    if (!reduce) {
      window.addEventListener("pointermove", onMove);
      document.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(tick);
    }
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, [ease]);
};
