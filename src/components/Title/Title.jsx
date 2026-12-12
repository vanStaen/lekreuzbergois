import React, { useEffect, useState } from "react";

import "./Title.less";

const WORDS = ["Boring", "Sexy", "Local", "Favorite", "French"];
const INTERVAL_MS = 3000;

export const Title = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % WORDS.length),
      INTERVAL_MS
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="brand">
      <div className="brand__mark">le Kreuzbergois</div>
      <div className="brand__desc">
        <span key={index} className="brand__word">
          {WORDS[index]}
        </span>{" "}
        photographer
      </div>
    </div>
  );
};
