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
