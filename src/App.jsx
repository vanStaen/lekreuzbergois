import React, { useLayoutEffect, useEffect } from "react";
import { observer } from "mobx-react";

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
  usePointer();

  useLayoutEffect(() => {
    defineVariableHeight();
  }, []);

  useEffect(() => {
    consoleGreetings();
  }, []);

  return (
    <div className="App">
      <Main />
    </div>
  );
});

export default App;
