import React, { useState } from "react";
import { observer } from "mobx-react-lite";

import { pictureStore } from "../../store/pictureStore";
import { thumbUrl } from "../../helpers/images";
import { Overlay } from "../Overlay/Overlay";
import { Title } from "../Title/Title";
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
    <div className="noirMobile">
      <header className="noirMobile__header">
        <Title />
        <LanguageSwitch />
      </header>

      <div className="noirMobile__list">
        {pictures.map((picture, i) => (
          <figure
            key={picture.id}
            className="noirMobile__item"
            onClick={() => open(picture.id)}
          >
            <img src={thumbUrl(picture)} alt={picture.desc} loading="lazy" draggable="false" />
            <figcaption>
              <span className="noirMobile__num">{pad(i + 1)}</span>
              <span className="noirMobile__title">{picture.desc}</span>
              <span className="noirMobile__year">{picture.year}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <footer className="noirMobile__footer">
        <SocialLinks />
        <QuietToggle />
      </footer>

      {showOverlay && <Overlay setShowOverlay={setShowOverlay} isMobile={true} />}
    </div>
  );
});
