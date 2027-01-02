// Stands in for Next's polyfill-module (see next.config). Only URL.canParse is
// newer than the oldest browsers Next supports (Safari 16.4).
if (!("canParse" in URL)) {
  URL.canParse = (url, base) => {
    try {
      return Boolean(new URL(url, base));
    } catch {
      return false;
    }
  };
}
