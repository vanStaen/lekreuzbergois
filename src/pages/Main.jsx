import React, { useEffect } from "react";
import { observer } from "mobx-react-lite";

import { Gallery } from "../components/Gallery/Gallery";
import { PinInput } from "../components/PinInput/PinInput";
import { pageStore } from "../store/pageStore";

import "./Main.less";

export const Main = observer(() => {
  useEffect(() => {
    document.body.classList.toggle(
      "is-uncensored",
      pageStore.showSensiblePictures
    );
  }, [pageStore.showSensiblePictures]);

  return (
    <main className="mainContainer">
      <Gallery />
      {pageStore.showPinInput && <PinInput />}
    </main>
  );
});
