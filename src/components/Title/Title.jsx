import React, { useEffect, useRef, useState } from "react";

import { SUBTITLE_WORDS as WORDS } from "./subtitleWords";
import "./Title.less";

const INTERVAL_MS = 3000;
const FLAP_MS = 70; // time per flap, like the clack of a station board
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Split-flap display: every cell flips through a few random letters before
// landing on its target, cells further right flipping a little longer.
const useSplitFlap = (word) => {
  const target = word.toUpperCase();
  const [cells, setCells] = useState(() =>
    target.split("").map((char) => ({ char, flips: 0 }))
  );
  const cellsRef = useRef(cells);
  cellsRef.current = cells;

  useEffect(() => {
    const current = cellsRef.current;
    if (current.map((c) => c.char).join("") === target) return undefined;

    if (reducedMotion()) {
      setCells(target.split("").map((char) => ({ char, flips: 0 })));
      return undefined;
    }

    const length = Math.max(current.length, target.length);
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
      (_, i) => current[i] || { char: " ", flips: 0 }
    );

    const timer = setInterval(() => {
      let busy = false;
      state = state.map((cell, i) => {
        const next = queues[i].shift();
        if (next === undefined) return cell;
        busy = busy || queues[i].length > 0;
        return { char: next, flips: cell.flips + 1 };
      });
      if (!busy) {
        clearInterval(timer);
        state = state.slice(0, target.length);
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
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % WORDS.length),
      INTERVAL_MS
    );
    return () => clearInterval(timer);
  }, []);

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
              {cell.char === " " ? " " : cell.char}
            </span>
          ))}
        </span>{" "}
        photographer
      </div>
    </div>
  );
};
