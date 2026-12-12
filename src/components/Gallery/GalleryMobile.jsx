import React, { useState } from "react";
import { observer } from "mobx-react-lite";

import { pageStore } from "../../store/pageStore";
import { pictureStore } from "../../store/pictureStore";
import { thumbUrl } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { SocialLinks } from "../Header/SocialLinks";
import { LanguageSwitch } from "../Header/LanguageSwitch";
import { QuietToggle } from "../QuietToggle/QuietToggle";

import "./GalleryMobile.less";

const pad = (n) => String(n).padStart(2, "0");

export const GalleryMobile = observer(() => {
  const [showOverlay, setShowOverlay] = useState(false);
  const pictures = pictureStore.getVisiblePictures();

  const open = (id) => {
    pictureStore.setSelectedPicture(id);
    setShowOverlay(true);
  };

  return (
    <div className="salonMobile">
      <header className="salonMobile__top">
        <SocialLinks />
        <LanguageSwitch />
      </header>
      <h1 className="salonMobile__wordmark">
        <span className="salon__le">le</span>
        <span>Kreuzbergois</span>
      </h1>
      <div className="salonMobile__desc">
        {pageStore.showSensiblePictures ? "Sexiest photographer" : "Boring photographer"}
      </div>

      <div className="salonMobile__wall">
        {[0, 1].map((c) => (
          <div className="salonMobile__column" key={c}>
            {pictures.map((picture, i) =>
              i % 2 !== c ? null : (
                <figure key={picture.id} onClick={() => open(picture.id)}>
                  <img src={thumbUrl(picture)} alt={picture.desc} loading="lazy" draggable="false" />
                  <figcaption>
                    <span className="salon__num">N°{pad(i + 1)}</span> {picture.desc}
                  </figcaption>
                </figure>
              )
            )}
          </div>
        ))}
      </div>

      <footer className="salonMobile__footer">
        <a href="mailto:info@lekreuzbergois.com">Pose for me.</a>
        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} isMobile={true} />}
    </div>
  );
});
