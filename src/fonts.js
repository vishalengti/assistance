import fs from "node:fs";
import path from "node:path";
import { PROJECT_DIR } from "./config.js";

// The dashboard's two typefaces, both free under the SIL Open Font License.
// They come from npm (@fontsource), so they live on this computer and nothing loads from Google.
const FONTS = {
  "instrument-serif-400.woff2": { family: "Instrument Serif", weight: 400, style: "normal", file: "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2" },
  "instrument-serif-400-italic.woff2": { family: "Instrument Serif", weight: 400, style: "italic", file: "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2" },
  "hanken-grotesk-400.woff2": { family: "Hanken Grotesk", weight: 400, style: "normal", file: "@fontsource/hanken-grotesk/files/hanken-grotesk-latin-400-normal.woff2" },
  "hanken-grotesk-500.woff2": { family: "Hanken Grotesk", weight: 500, style: "normal", file: "@fontsource/hanken-grotesk/files/hanken-grotesk-latin-500-normal.woff2" },
  "hanken-grotesk-600.woff2": { family: "Hanken Grotesk", weight: 600, style: "normal", file: "@fontsource/hanken-grotesk/files/hanken-grotesk-latin-600-normal.woff2" },
  "hanken-grotesk-700.woff2": { family: "Hanken Grotesk", weight: 700, style: "normal", file: "@fontsource/hanken-grotesk/files/hanken-grotesk-latin-700-normal.woff2" },
};

export const FONT_URL = "/plugins/assistance/fonts/";

// Where a font file sits on disk, or null if it isn't installed (then the page uses Georgia and Segoe UI).
export function fontFile(name) {
  const font = Object.hasOwn(FONTS, name) ? FONTS[name] : null;
  if (!font) return null;
  const file = path.join(PROJECT_DIR, "node_modules", font.file);
  return fs.existsSync(file) ? file : null;
}

// The @font-face rules for the page. "swap" shows the fallback font until the real one is ready.
export function fontFaceCss() {
  return Object.entries(FONTS)
    .filter(([name]) => fontFile(name))
    .map(([name, f]) => `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url(${FONT_URL}${name}) format('woff2')}`)
    .join("\n");
}

// For the offline preview, which opens as a plain file: put the fonts inside the page itself.
export function inlineFonts(html) {
  return html.replace(new RegExp(`url\\(${FONT_URL}([a-z0-9-]+\\.woff2)\\)`, "g"), (match, name) => {
    const file = fontFile(name);
    return file ? `url(data:font/woff2;base64,${fs.readFileSync(file).toString("base64")})` : match;
  });
}