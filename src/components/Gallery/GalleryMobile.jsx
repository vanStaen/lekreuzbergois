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
    <div className="peepMobile">
      <header className="peepMobile__header">
        <div>
          <div className="peep__mark">le Kreuzbergois</div>
          <div className="peep__desc">
            {pageStore.showSensiblePictures ? "Sexiest photographer" : "Boring photographer"}
          </div>
        </div>
        <LanguageSwitch />
      </header>

      {pictures.map((picture, i) => (
        <figure key={picture.id} className="peepMobile__item" onClick={() => open(picture.id)}>
          <img src={thumbUrl(picture)} alt={picture.desc} loading="lazy" draggable="false" />
          <figcaption>
            <span className="peepMobile__num">
              N°{pad(i + 1)} · {picture.year}
            </span>
            <span className="peepMobile__title">{picture.desc}</span>
          </figcaption>
        </figure>
      ))}

      <footer className="peepMobile__footer">
        <SocialLinks />
        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} isMobile={true} />}
    </div>
  );
});
