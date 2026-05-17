// Mala (rosary) progress widget — 18 beads in a circle.
// One bead per level: completed beads turn gold, the next bead pulses,
// remaining beads stay pale. No gradients, no clip-paths — just circles
// and color, so rendering is rock-solid across browsers.
//
// API:
//   renderMala(host, { completed, total })
//   animateMalaTo(host, beforeCount, afterCount, total)
//   toDevNum(n)

const NS = "http://www.w3.org/2000/svg";

const VB_W = 240;
const VB_H = 240;
const CX = 120;
const CY = 110;
const RADIUS = 78;     // distance from center to each bead's center
const BEAD_R = 10;     // bead radius

export function renderMala(host, { completed = 0, total = 18 } = {}) {
  if (!host) return;
  host.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "mala-widget";

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${VB_W} ${VB_H}`);
  svg.setAttribute("xmlns", NS);

  // Thread — thin maroon circle that the beads sit on.
  const thread = document.createElementNS(NS, "circle");
  thread.setAttribute("cx", String(CX));
  thread.setAttribute("cy", String(CY));
  thread.setAttribute("r", String(RADIUS));
  thread.setAttribute("fill", "none");
  thread.setAttribute("stroke", "#6B5208");
  thread.setAttribute("stroke-width", "1");
  thread.setAttribute("opacity", "0.45");
  svg.appendChild(thread);

  // 18 beads, starting at 12 o'clock, going clockwise so progress
  // reads naturally left → right across the top.
  for (let i = 0; i < total; i++) {
    const angle = -Math.PI / 2 + (i / total) * Math.PI * 2;
    const x = CX + RADIUS * Math.cos(angle);
    const y = CY + RADIUS * Math.sin(angle);
    const bead = document.createElementNS(NS, "circle");
    bead.setAttribute("cx", String(x));
    bead.setAttribute("cy", String(y));
    bead.setAttribute("r", String(BEAD_R));
    bead.setAttribute("stroke", "#3A1410");
    bead.setAttribute("stroke-width", "1.2");
    bead.dataset.index = String(i);
    bead.classList.add("mala-bead");
    // Per-bead transform-origin so the CSS pulse animation scales
    // around the bead's own center, not the SVG origin.
    bead.style.transformOrigin = `${x}px ${y}px`;
    svg.appendChild(bead);
  }

  // Guru bead — the larger bead at the bottom where the loop joins.
  const guru = document.createElementNS(NS, "circle");
  guru.setAttribute("cx", String(CX));
  guru.setAttribute("cy", String(CY + RADIUS + 16));
  guru.setAttribute("r", "11");
  guru.setAttribute("fill", "#6B1F1F");
  guru.setAttribute("stroke", "#3A1410");
  guru.setAttribute("stroke-width", "1.2");
  guru.classList.add("mala-guru");
  svg.appendChild(guru);

  // A small tassel hanging from the guru bead.
  const tassel = document.createElementNS(NS, "g");
  tassel.classList.add("mala-tassel");
  const top = document.createElementNS(NS, "path");
  top.setAttribute("d",
    `M ${CX - 6} ${CY + RADIUS + 24} L ${CX + 6} ${CY + RADIUS + 24} L ${CX} ${CY + RADIUS + 32} Z`);
  top.setAttribute("fill", "#B8860B");
  top.setAttribute("stroke", "#6B5208");
  top.setAttribute("stroke-width", "0.8");
  tassel.appendChild(top);
  // dangling threads
  for (let i = -3; i <= 3; i++) {
    const t = document.createElementNS(NS, "line");
    t.setAttribute("x1", String(CX));
    t.setAttribute("y1", String(CY + RADIUS + 32));
    t.setAttribute("x2", String(CX + i * 2.2));
    t.setAttribute("y2", String(CY + RADIUS + 46));
    t.setAttribute("stroke", "#6B1F1F");
    t.setAttribute("stroke-width", "1.2");
    t.setAttribute("stroke-linecap", "round");
    tassel.appendChild(t);
  }
  svg.appendChild(tassel);

  wrap.appendChild(svg);

  const caption = document.createElement("div");
  caption.className = "mala-caption devanagari";
  caption.textContent = captionFor(completed, total);
  wrap.appendChild(caption);

  host.appendChild(wrap);
  applyProgress(wrap, completed, total);
}

function applyProgress(wrap, completed, total) {
  const clamped = Math.max(0, Math.min(total, completed));
  wrap.querySelectorAll(".mala-bead").forEach((bead) => {
    const i = Number(bead.dataset.index);
    bead.classList.toggle("done", i < clamped);
    bead.classList.toggle("next", i === clamped && clamped < total);
  });
  wrap.classList.toggle("full", clamped >= total);
}

export function animateMalaTo(host, beforeCount, afterCount, total = 18) {
  if (!host) return;
  const wrap = host.querySelector(".mala-widget");
  if (!wrap) return renderMala(host, { completed: afterCount, total });
  applyProgress(wrap, beforeCount, total);
  requestAnimationFrame(() => {
    setTimeout(() => {
      applyProgress(wrap, afterCount, total);
      const caption = wrap.querySelector(".mala-caption");
      if (caption) caption.textContent = captionFor(afterCount, total);
    }, 180);
  });
}

function captionFor(completed, total) {
  if (completed <= 0) return "माला";
  if (completed >= total) return "पूर्ण माला";
  return `${toDevNum(completed)} / ${toDevNum(total)}`;
}

const DEV_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
export function toDevNum(n) {
  return String(n).split("").map((d) => DEV_DIGITS[Number(d)] ?? d).join("");
}
