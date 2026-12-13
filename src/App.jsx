import React, { useLayoutEffect, useEffect } from "react";
import { observer } from "mobx-react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";

import { Main } from "./pages/Main";
import { Shop } from "./pages/Shop";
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
    <HashRouter>
      <div className="App">
        <Routes>
          <Route path="/" element={<Main />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </HashRouter>
  );
});

export default App;
