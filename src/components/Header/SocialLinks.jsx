import React from "react";
import { observer } from "mobx-react-lite";

import { pageStore } from "../../store/pageStore";

export const SocialLinks = observer(({ className = "socialLinks" }) => (
  <nav className={className}>
    <a href="https://instagram.com/le_kreuzbergois" target="_blank" rel="noreferrer">
      Instagram
    </a>
    {pageStore.showSensiblePictures && (
      <a href="https://fetlife.com/users/8983549" target="_blank" rel="noreferrer">
        Fetlife
      </a>
    )}
    <a href="mailto:info@lekreuzbergois.com">Email</a>
  </nav>
));
