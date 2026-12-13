import React from "react";
import { observer } from "mobx-react-lite";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { pageStore } from "../../store/pageStore";

export const SocialLinks = observer(({ className = "socialLinks" }) => {
  const { t } = useTranslation();
  const onShop = useLocation().pathname === "/shop";
  return (
    <nav className={className}>
      {onShop ? (
        <Link to="/">{t("gallery.photographs")}</Link>
      ) : (
        <Link to="/shop">{t("shop.title")}</Link>
      )}
      <a
        href="https://instagram.com/le_kreuzbergois"
        target="_blank"
        rel="noreferrer"
      >
        Instagram
      </a>
      {pageStore.showSensiblePictures && (
        <a
          href="https://fetlife.com/users/8983549"
          target="_blank"
          rel="noreferrer"
        >
          Fetlife
        </a>
      )}
      <a href="mailto:info@lekreuzbergois.com">Email</a>
    </nav>
  );
});
