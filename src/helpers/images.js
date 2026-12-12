// Resolve every picture to a static URL at build time (asset/resource),
// instead of a dynamic import per render.
const thumbs = require.context("../img/thumbs", false, /\.(jpe?g|png)$/);
const full = require.context("../img/full", false, /\.(jpe?g|png)$/);

const resolve = (ctx, picture) => {
  const mod = ctx(`./${picture.name}.${picture.imgtype}`);
  return mod && mod.default ? mod.default : mod;
};

export const thumbUrl = (picture) => resolve(thumbs, picture);
export const fullUrl = (picture) => resolve(full, picture);

// Pixel size of each thumbnail, so layouts can reserve the right space
// (original proportions) before the image has loaded.
const THUMB_SIZES = {
  "001": [500, 491],
  "002": [438, 393],
  "003": [500, 536],
  "004": [500, 494],
  "005": [500, 500],
  "006": [500, 639],
  "007": [500, 500],
  "008": [500, 618],
  "009": [500, 500],
  "010": [500, 548],
  "011": [500, 526],
  "012": [500, 500],
  "013": [500, 500],
  "014": [500, 550],
  "015": [500, 549],
  "016": [498, 589],
  "017": [800, 876],
  "018": [497, 634],
  "019": [500, 577],
  "020": [500, 511],
  "021": [500, 522],
  "022": [500, 529],
  "023": [500, 476],
  "024": [500, 665],
  "025": [406, 538],
  "026": [500, 546],
};

export const thumbSize = (picture) => THUMB_SIZES[picture.name] || [4, 5];
