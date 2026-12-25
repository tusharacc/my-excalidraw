// Pure helpers: detect LaTeX in text and turn mixed text+math into one TeX expression.

// \( ... \)  \[ ... \]  $$ ... $$  $ ... $   (single $ must not be followed/preceded by space, to skip prices)
const MATH_RE = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$/g;

export const hasLatex = (text) => { MATH_RE.lastIndex = 0; return MATH_RE.test(text); };

const TEXT_ESC = { "%": "\\%", "&": "\\&", "_": "\\_", "{": "\\{", "}": "\\}", "$": "\\$", "#": "\\#" };
// Characters MathJax refuses in \text{}: emit them in math mode instead.
const BREAKOUT = { "\\": "x5C", "^": "x5E", "~": "x7E" };

export function escapeText(s) {
  let out = "", buf = "";
  const flush = () => { if (buf) out += `\\text{${buf}}`; buf = ""; };
  for (const ch of s) {
    if (BREAKOUT[ch]) { flush(); out += `\\unicode{${BREAKOUT[ch]}}`; }
    else buf += TEXT_ESC[ch] ?? ch;
  }
  flush();
  return out;
}

/**
 * Source → TeX.
 *  - No delimiters: the whole source is LaTeX (what you type in the LaTeX dialog).
 *  - With delimiters: mixed text; plain parts become \text{}, lines become array rows.
 */
export function sourceToTex(source) {
  const src = source.trim();
  if (!hasLatex(src)) return src;

  const lines = [""];
  let last = 0;
  MATH_RE.lastIndex = 0;
  const pushText = (t) => {
    t.split("\n").forEach((part, i) => {
      if (i > 0) lines.push("");
      lines[lines.length - 1] += escapeText(part);
    });
  };
  for (let m; (m = MATH_RE.exec(src)); ) {
    pushText(src.slice(last, m.index));
    const [, inline, display, ddollar, dollar] = m;
    const math = inline ?? dollar ?? `\\displaystyle ${display ?? ddollar}`;
    lines[lines.length - 1] += `{${math.replace(/\n/g, " ")}}`;
    last = MATH_RE.lastIndex;
  }
  pushText(src.slice(last));
  if (lines.length === 1) return lines[0];
  return `\\begin{array}{l} ${lines.map((l) => l || "\\text{}").join(" \\\\ ")} \\end{array}`;
}
