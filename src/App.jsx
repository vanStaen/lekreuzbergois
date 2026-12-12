import React, { useLayoutEffect, useEffect } from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { Main } from "./pages/Main";
import { consoleGreetings } from "./helpers/consoleGreetings";
import { usePointer } from "./helpers/usePointer";

import "../src/lib/i18n";
import "./App.less";

const defineVariableHeight = () => {
  let vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty("--vh", `${vh}px`);
};

window.addEventListener("resize", defineVariableHeight);

const App = observer(() => {
  const { i18n } = useTranslation();
  usePointer();

  useLayoutEffect(() => {
    defineVariableHeight();
  }, []);

  useEffect(() => {
    const language = navigator.language || navigator.userLanguage;
    if (language.startsWith("de")) {
      i18n.changeLanguage("de-DE");
    } else if (language.startsWith("fr")) {
      i18n.changeLanguage("fr-FR");
    } else {
      i18n.changeLanguage("en-US");
    }
    consoleGreetings();
  }, [i18n]);

  return (
    <div className="App">
      <Main />
    </div>
  );
});

export default App;
