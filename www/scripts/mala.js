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
const CY = 130;        // shifted down a touch so the top-mounted meru + crown fit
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

  // Meru / sumeru — the larger anchor bead at the top of the mala
  // where the loop is tied. By tradition you never count past it.
  const meruY = CY - RADIUS - 22;
  const meru = document.createElementNS(NS, "circle");
  meru.setAttribute("cx", String(CX));
  meru.setAttribute("cy", String(meruY));
  meru.setAttribute("r", "12");
  meru.setAttribute("fill", "#6B1F1F");
  meru.setAttribute("stroke", "#3A1410");
  meru.setAttribute("stroke-width", "1.2");
  meru.classList.add("mala-meru");
  svg.appendChild(meru);

  // Small śikhā (flame / topknot) above the meru — a traditional
  // crown above the sumeru bead. Three short golden rays.
  const crown = document.createElementNS(NS, "g");
  crown.classList.add("mala-crown");
  for (const dx of [-4, 0, 4]) {
    const ray = document.createElementNS(NS, "line");
    ray.setAttribute("x1", String(CX + dx * 0.4));
    ray.setAttribute("y1", String(meruY - 12));
    ray.setAttribute("x2", String(CX + dx));
    ray.setAttribute("y2", String(meruY - 22));
    ray.setAttribute("stroke", "#B8860B");
    ray.setAttribute("stroke-width", "1.5");
    ray.setAttribute("stroke-linecap", "round");
    crown.appendChild(ray);
  }
  svg.appendChild(crown);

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
