import React, { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";

import { Gallery } from "../components/Gallery/Gallery";
import { GalleryMobile } from "../components/Gallery/GalleryMobile";
import { PinInput } from "../components/PinInput/PinInput";
import { isMobileCheck } from "../helpers/checkMobileTablet";
import { pageStore } from "../store/pageStore";

import "./Main.less";

const THRESHOLD_IN_PX_BEFORE_SHOWING_MOBILE_GALLERY = 690;

const isSmallScreen = () =>
  isMobileCheck() ||
  window.innerWidth < THRESHOLD_IN_PX_BEFORE_SHOWING_MOBILE_GALLERY;

export const Main = observer(() => {
  const [showMobileVersion, setShowMobileVersion] = useState(isSmallScreen());

  useEffect(() => {
    const onResize = () => setShowMobileVersion(isSmallScreen());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    document.body.classList.toggle(
      "is-uncensored",
      pageStore.showSensiblePictures
    );
  }, [pageStore.showSensiblePictures]);

  return (
    <main className="mainContainer">
      {showMobileVersion ? <GalleryMobile /> : <Gallery />}
      {pageStore.showPinInput && <PinInput />}
    </main>
  );
});
