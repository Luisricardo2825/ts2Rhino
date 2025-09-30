import { getPolyfill } from ".";

function getPolyfills() {
  return getPolyfill("./polyfills/polyfills.js");
}

function getES5polyfill() {
  return getPolyfill("./polyfills/es5.js");
}

function getPromisePolyfill() {
  return getPolyfill("./polyfills/Promise.js");
}

export { getPolyfills, getES5polyfill, getPromisePolyfill };
