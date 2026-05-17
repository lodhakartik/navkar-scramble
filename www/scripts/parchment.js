// Scroll-unfurl progress widget. SVG-based, no assets.
//
// renderScroll(host, { completed, total }) — draws a furled scroll whose
// open width grows with progress. Lines of glyphs appear behind the open
// section to suggest unrolled text.

import { LINES } from "./lines.js";

const NS = "http://www.w3.org/2000/svg";

export function renderScroll(host, { completed = 0, total = 18 } = {}) {
  if (!host) return;
  host.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "scroll-widget";

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 300 180");
  svg.setAttribute("xmlns", NS);

  // Parchment back (full width — what the unfurl reveals)
  const parchment = document.createElementNS(NS, "rect");
  parchment.setAttribute("x", "30");
  parchment.setAttribute("y", "30");
  parchment.setAttribute("width", "240");
  parchment.setAttribute("height", "120");
  parchment.setAttribute("rx", "4");
  parchment.setAttribute("fill", "#F4E5C2");
  parchment.setAttribute("stroke", "#8C6A1F");
  parchment.setAttribute("stroke-width", "1");
  svg.appendChild(parchment);

  // Ink lines that appear as the scroll opens (sample squiggles representing text)
  const linesGroup = document.createElementNS(NS, "g");
  linesGroup.setAttribute("class", "scroll-text");
  // up to 9 thin ink strokes spanning the parchment
  for (let i = 0; i < 9; i++) {
    const y = 42 + i * 12;
    const inkLine = document.createElementNS(NS, "path");
    // wavy underline-style stroke evoking devanagari shirorekha
    inkLine.setAttribute("d", `M40 ${y} Q80 ${y - 2} 120 ${y} T200 ${y} T260 ${y}`);
    inkLine.setAttribute("fill", "none");
    inkLine.setAttribute("stroke", "#2B1810");
    inkLine.setAttribute("stroke-width", "1.2");
    inkLine.setAttribute("stroke-linecap", "round");
    inkLine.setAttribute("opacity", "0");
    inkLine.dataset.lineIndex = String(i);
    linesGroup.appendChild(inkLine);
  }
  svg.appendChild(linesGroup);

  // Left rolled-up edge (decorative scroll roller)
  const rollerL = makeRoller(20, 30, 120);
  svg.appendChild(rollerL);

  // Right rolled-up edge — its X moves rightward as progress increases
  const rollerR = makeRoller(280, 30, 120);
  rollerR.classList.add("right-roller");
  svg.appendChild(rollerR);

  // Cover plate — hides the still-furled portion on the right.
  // Its left edge slides right with progress; at 100% it's tucked behind the right roller.
  const cover = document.createElementNS(NS, "rect");
  cover.setAttribute("y", "30");
  cover.setAttribute("width", "240");
  cover.setAttribute("height", "120");
  cover.setAttribute("fill", "#D9C28C");
  cover.setAttribute("stroke", "#8C6A1F");
  cover.setAttribute("stroke-width", "0.5");
  cover.classList.add("scroll-cover");
  svg.appendChild(cover);

  wrap.appendChild(svg);

  const caption = document.createElement("div");
  caption.className = "scroll-caption";
  caption.textContent = captionFor(completed, total);
  wrap.appendChild(caption);

  host.appendChild(wrap);
  applyProgress(wrap, completed, total);
}

function makeRoller(cx, y, h) {
  const g = document.createElementNS(NS, "g");
  const body = document.createElementNS(NS, "rect");
  body.setAttribute("x", String(cx - 8));
  body.setAttribute("y", String(y - 4));
  body.setAttribute("width", "16");
  body.setAttribute("height", String(h + 8));
  body.setAttribute("rx", "4");
  body.setAttribute("fill", "#6B1F1F");
  body.setAttribute("stroke", "#3A1410");
  body.setAttribute("stroke-width", "1");
  g.appendChild(body);

  const capTop = document.createElementNS(NS, "ellipse");
  capTop.setAttribute("cx", String(cx));
  capTop.setAttribute("cy", String(y - 4));
  capTop.setAttribute("rx", "10");
  capTop.setAttribute("ry", "3");
  capTop.setAttribute("fill", "#B8860B");
  capTop.setAttribute("stroke", "#6B5208");
  capTop.setAttribute("stroke-width", "0.8");
  g.appendChild(capTop);

  const capBot = document.createElementNS(NS, "ellipse");
  capBot.setAttribute("cx", String(cx));
  capBot.setAttribute("cy", String(y + h + 4));
  capBot.setAttribute("rx", "10");
  capBot.setAttribute("ry", "3");
  capBot.setAttribute("fill", "#B8860B");
  capBot.setAttribute("stroke", "#6B5208");
  capBot.setAttribute("stroke-width", "0.8");
  g.appendChild(capBot);

  return g;
}

function applyProgress(wrap, completed, total) {
  const ratio = total > 0 ? Math.max(0, Math.min(1, completed / total)) : 0;
  const startX = 30;     // left edge of parchment
  const endX = 270;      // right edge of parchment
  const totalWidth = endX - startX;
  // Reveal width grows with progress
  const revealWidth = totalWidth * ratio;
  // Cover starts immediately after revealed area, extends to end
  const coverX = startX + revealWidth;
  const coverWidth = endX - coverX;

  const cover = wrap.querySelector(".scroll-cover");
  cover.setAttribute("x", String(coverX));
  cover.setAttribute("width", String(Math.max(0, coverWidth)));

  // Right roller slides to coverX (sits on the edge of unrolled section)
  const rollerR = wrap.querySelector(".right-roller");
  const dx = coverX - 280; // original cx was 280
  rollerR.setAttribute("transform", `translate(${dx}, 0)`);

  // Reveal proportional number of ink lines: completed/2 (since 18 levels = 2 per line)
  const linesShown = Math.min(LINES.length, Math.ceil(completed / 2));
  wrap.querySelectorAll(".scroll-text path").forEach((p) => {
    const i = Number(p.dataset.lineIndex);
    p.setAttribute("opacity", i < linesShown ? "0.85" : "0");
  });
}

// Used by app.js to animate from `before` to `after` after a level completes.
export function animateScrollTo(host, beforeCount, afterCount, total = 18) {
  if (!host) return;
  const wrap = host.querySelector(".scroll-widget");
  if (!wrap) return renderScroll(host, { completed: afterCount, total });
  // Re-render at "before" then ramp to "after"
  applyProgress(wrap, beforeCount, total);
  requestAnimationFrame(() => {
    setTimeout(() => {
      applyProgress(wrap, afterCount, total);
      const caption = wrap.querySelector(".scroll-caption");
      if (caption) caption.textContent = captionFor(afterCount, total);
    }, 180);
  });
}

function captionFor(completed, total) {
  if (completed <= 0) return "बंद पोथी"; // closed scroll
  if (completed >= total) return "सम्पूर्ण पोथी"; // complete scroll
  return `${toDevNum(completed)} / ${toDevNum(total)}`;
}

const DEV_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
export function toDevNum(n) {
  return String(n).split("").map((d) => DEV_DIGITS[Number(d)] ?? d).join("");
}
