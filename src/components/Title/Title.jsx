import React, { useEffect, useRef, useState } from "react";

import { SUBTITLE_WORDS as WORDS } from "./subtitleWords";
import "./Title.less";

const READ_MS = 2500; // time a phrase stays still once all its letters landed
const FLAP_MS = 70; // time per flap, like the clack of a station board
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Split-flap display: every cell flips through a few random letters before
// landing on its target, cells further right flipping a little longer.
// While flipping, each cell keeps the width of the matching letter of the
// longer phrase (outgoing or incoming), so the board is never wider than it.
const useSplitFlap = (target) => {
  const [cells, setCells] = useState(() =>
    target.split("").map((char) => ({ char, size: char, flips: 0 }))
  );
  const cellsRef = useRef(cells);
  cellsRef.current = cells;

  useEffect(() => {
    const current = cellsRef.current;
    if (current.map((c) => c.char).join("") === target) return undefined;

    if (reducedMotion()) {
      setCells(target.split("").map((char) => ({ char, size: char, flips: 0 })));
      return undefined;
    }

    const outgoing = current.map((c) => c.char).join("");
    const longer = outgoing.length > target.length ? outgoing : target;
    const length = longer.length;
    const queues = Array.from({ length }, (_, i) => {
      const steps = 2 + i + Math.floor(Math.random() * 3);
      const queue = Array.from(
        { length: steps },
        () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
      );
      queue.push(target[i] || " ");
      return queue;
    });

    let state = Array.from(
      { length },
      (_, i) => ({ ...(current[i] || { char: " ", flips: 0 }), size: longer[i] })
    );

    const timer = setInterval(() => {
      let busy = false;
      state = state.map((cell, i) => {
        const next = queues[i].shift();
        if (next === undefined) return cell;
        busy = busy || queues[i].length > 0;
        return { ...cell, char: next, flips: cell.flips + 1 };
      });
      if (!busy) {
        clearInterval(timer);
        state = state
          .slice(0, target.length)
          .map((cell) => ({ ...cell, size: cell.char }));
      }
      setCells(state);
    }, FLAP_MS);

    return () => clearInterval(timer);
  }, [target]);

  return cells;
};

export const Title = () => {
  const [index, setIndex] = useState(0);
  const cells = useSplitFlap(WORDS[index]);

  useEffect(() => {
    // The last letter flips up to length + 3 times before landing.
    const settleMs = (WORDS[index].length + 4) * FLAP_MS;
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % WORDS.length),
      settleMs + READ_MS
    );
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div className="brand">
      <div className="brand__mark">
        <span className="brand__le">le</span>Kreuzbergois
      </div>
      <div className="brand__desc">
        <span className="brand__word" aria-label={WORDS[index]}>
          {cells.map((cell, i) => (
            <span
              key={`${i}-${cell.flips}`}
              className={cell.flips ? "brand__flap brand__flap--flip" : "brand__flap"}
              aria-hidden="true"
            >
              <span className="brand__flapSize">
                {cell.size === " " ? "\u00a0" : cell.size}
              </span>
              <span className="brand__flapFace">
                {cell.char === " " ? "\u00a0" : cell.char}
              </span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
};
