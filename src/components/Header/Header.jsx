import React from "react";
import { observer } from "mobx-react-lite";

import { Title } from "../Title/Title";
import { LanguageSwitch } from "./LanguageSwitch";
import { SocialLinks } from "./SocialLinks";

import "./Header.less";

export const Header = observer(() => (
  <header className="siteHeader">
    <Title />
    <div className="siteHeader__right">
      <SocialLinks />
      <LanguageSwitch />
    </div>
  </header>
));
