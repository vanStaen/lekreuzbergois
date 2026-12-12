import React from "react";
import { observer } from "mobx-react-lite";

import { pageStore } from "../../store/pageStore";

import "./Title.less";

export const Title = observer(() => (
  <div className="brand">
    <div className="brand__mark">le Kreuzbergois</div>
    <div className="brand__desc">
      {pageStore.showSensiblePictures ? "Sexiest photographer" : "Boring photographer"}
    </div>
  </div>
));
