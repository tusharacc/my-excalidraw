// MathJax (TeX → self-contained SVG). Imported lazily so app start-up stays fast.
import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";
import { sourceToTex } from "./tex.js";

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document("", {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: "local" }), // glyphs as paths: no fonts needed
});

const OVERSAMPLE = 4; // intrinsic SVG size multiplier so zooming in stays crisp

/**
 * Render a source string (pure LaTeX, or text with \( \) / $ $ math) to an SVG data URL.
 * Returns { dataURL, svg, width, height } in scene px for the given fontSize; throws Error on TeX errors.
 */
export function renderLatex(source, { fontSize = 20, color = "#1e1e1e" } = {}) {
  const tex = sourceToTex(source);
  if (!tex) throw new Error("Nothing to render");
  let svg = adaptor.innerHTML(doc.convert(tex, { display: true }));
  const err = svg.match(/data-mjx-error="([^"]*)"/);
  if (err) throw new Error(err[1]);

  // viewBox is in 1/1000 em → scene px = units / 1000 * fontSize
  const vb = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
  const width = (parseFloat(vb[3]) / 1000) * fontSize;
  const height = (parseFloat(vb[4]) / 1000) * fontSize;
  svg = svg
    .replace(/currentColor/g, color)
    .replace(/ style="[^"]*"/, "")
    .replace(/ width="[^"]*"/, ` width="${(width * OVERSAMPLE).toFixed(1)}"`)
    .replace(/ height="[^"]*"/, ` height="${(height * OVERSAMPLE).toFixed(1)}"`);
  const dataURL = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  return { dataURL, svg, width, height };
}
