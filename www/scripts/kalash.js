// Purna Kalash progress widget. SVG-based, no assets.
//
// API:
//   renderKalash(host, { completed, total })
//   animateKalashTo(host, beforeCount, afterCount, total)
//   toDevNum(n)
//
// Visual: brass kalash (pot) with mango leaves and a coconut on top.
// A golden/saffron water level rises as completed/total grows. At total
// (पूर्ण कलश) the coconut glows gold and the leaves fully saturate.

const NS = "http://www.w3.org/2000/svg";

// viewBox is 200×260 so the pot stands taller than wide.
const VB_W = 200;
const VB_H = 260;

// Pot geometry — keep these in sync with the path strings below.
const POT_TOP_Y = 80;     // rim y (top of water travel)
const POT_BASE_Y = 232;   // bottom of the water column
const WATER_X = 40;       // water rect spans 40..160 horizontally; clipped by pot path

let dropCounter = 0; // unique id for droplet animation triggers

export function renderKalash(host, { completed = 0, total = 18 } = {}) {
  if (!host) return;
  host.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "kalash-widget";

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${VB_W} ${VB_H}`);
  svg.setAttribute("xmlns", NS);

  // ----- gradients & clip path (defs) ---------------------------------
  const defs = document.createElementNS(NS, "defs");

  const brassGrad = makeLinearGrad("brass-grad", [
    [0, "#E8C064"], [0.45, "#B8860B"], [1, "#6B5208"],
  ]);
  defs.appendChild(brassGrad);

  const waterGrad = makeLinearGrad("water-grad", [
    [0, "#FFD08A"], [0.6, "#FFA726"], [1, "#C9670B"],
  ]);
  defs.appendChild(waterGrad);

  const coconutGrad = makeLinearGrad("coconut-grad", [
    [0, "#8C5C2E"], [1, "#4A2E14"],
  ]);
  defs.appendChild(coconutGrad);

  const haloGrad = document.createElementNS(NS, "radialGradient");
  haloGrad.setAttribute("id", "halo-grad");
  haloGrad.innerHTML = `
    <stop offset="0%"   stop-color="#FFE8A0" stop-opacity="0.9"/>
    <stop offset="60%"  stop-color="#FFD06A" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="#FFD06A" stop-opacity="0"/>
  `;
  defs.appendChild(haloGrad);

  // Clip path matching the pot interior — water rect is clipped to this.
  const clip = document.createElementNS(NS, "clipPath");
  clip.setAttribute("id", "pot-interior");
  const clipPath = document.createElementNS(NS, "path");
  clipPath.setAttribute("d", potInteriorPath());
  clip.appendChild(clipPath);
  defs.appendChild(clip);

  svg.appendChild(defs);

  // ----- halo (behind pot, only visible at full) ----------------------
  const halo = document.createElementNS(NS, "circle");
  halo.setAttribute("cx", "100");
  halo.setAttribute("cy", "150");
  halo.setAttribute("r", "120");
  halo.setAttribute("fill", "url(#halo-grad)");
  halo.classList.add("kalash-halo");
  svg.appendChild(halo);

  // ----- pot silhouette (outer) ---------------------------------------
  const pot = document.createElementNS(NS, "path");
  pot.setAttribute("d", potOuterPath());
  pot.setAttribute("fill", "url(#brass-grad)");
  pot.setAttribute("stroke", "#3A1410");
  pot.setAttribute("stroke-width", "1.5");
  pot.setAttribute("stroke-linejoin", "round");
  svg.appendChild(pot);

  // Belly decoration — ॥ श्री ॥ in faded brass-deep
  const motif = document.createElementNS(NS, "text");
  motif.setAttribute("x", String(VB_W / 2));
  motif.setAttribute("y", "170");
  motif.setAttribute("text-anchor", "middle");
  motif.setAttribute("font-family", "'Tiro Devanagari Sanskrit', 'Noto Sans Devanagari', serif");
  motif.setAttribute("font-size", "20");
  motif.setAttribute("fill", "#3A1410");
  motif.setAttribute("opacity", "0.45");
  motif.textContent = "॥ श्री ॥";
  svg.appendChild(motif);

  // ----- water layer (clipped to pot interior) ------------------------
  const waterGroup = document.createElementNS(NS, "g");
  waterGroup.setAttribute("clip-path", "url(#pot-interior)");

  const water = document.createElementNS(NS, "rect");
  water.setAttribute("x", String(WATER_X));
  water.setAttribute("width", String(VB_W - 2 * WATER_X));
  water.setAttribute("fill", "url(#water-grad)");
  water.classList.add("kalash-water");
  waterGroup.appendChild(water);

  // Surface highlight — sits at the top edge of the water column
  const surface = document.createElementNS(NS, "ellipse");
  surface.setAttribute("rx", "30");
  surface.setAttribute("ry", "2.2");
  surface.setAttribute("cx", String(VB_W / 2));
  surface.setAttribute("fill", "rgba(255,255,255,0.45)");
  surface.classList.add("kalash-water-surface");
  waterGroup.appendChild(surface);

  svg.appendChild(waterGroup);

  // ----- rim highlight on top of pot mouth ----------------------------
  const rim = document.createElementNS(NS, "ellipse");
  rim.setAttribute("cx", "100");
  rim.setAttribute("cy", "80");
  rim.setAttribute("rx", "38");
  rim.setAttribute("ry", "6");
  rim.setAttribute("fill", "#E8C064");
  rim.setAttribute("stroke", "#3A1410");
  rim.setAttribute("stroke-width", "1.5");
  svg.appendChild(rim);

  // ----- mango leaves (5, fanning from rim) ---------------------------
  const leavesGroup = document.createElementNS(NS, "g");
  leavesGroup.classList.add("kalash-leaves");
  const leafSpecs = [
    { angle: -50, scale: 0.9, hueDeep: false },
    { angle: -25, scale: 1.05, hueDeep: true },
    { angle: 0,   scale: 1.15, hueDeep: false },
    { angle: 25,  scale: 1.05, hueDeep: true },
    { angle: 50,  scale: 0.9, hueDeep: false },
  ];
  leafSpecs.forEach((spec, i) => {
    const leaf = document.createElementNS(NS, "path");
    // Leaf shape: pointed teardrop, drawn pointing UP from origin (0,0)
    leaf.setAttribute("d", "M0 0 C -10 -12 -10 -32 0 -52 C 10 -32 10 -12 0 0 Z");
    leaf.setAttribute("fill", spec.hueDeep ? "#1A4A28" : "#2D6B3F");
    leaf.setAttribute("stroke", "#0E2D18");
    leaf.setAttribute("stroke-width", "1");
    leaf.setAttribute("transform",
      `translate(100, 78) rotate(${spec.angle}) scale(${spec.scale})`);
    leaf.classList.add("kalash-leaf");
    leaf.style.transformOrigin = `100px 78px`;
    leavesGroup.appendChild(leaf);

    // Center vein
    const vein = document.createElementNS(NS, "line");
    vein.setAttribute("x1", "0"); vein.setAttribute("y1", "-2");
    vein.setAttribute("x2", "0"); vein.setAttribute("y2", "-50");
    vein.setAttribute("stroke", "#0E2D18");
    vein.setAttribute("stroke-width", "0.8");
    vein.setAttribute("stroke-linecap", "round");
    vein.setAttribute("transform",
      `translate(100, 78) rotate(${spec.angle}) scale(${spec.scale})`);
    vein.classList.add("kalash-leaf");
    leavesGroup.appendChild(vein);
  });
  svg.appendChild(leavesGroup);

  // ----- coconut (श्रीफल) on top --------------------------------------
  const coconutGroup = document.createElementNS(NS, "g");
  coconutGroup.classList.add("kalash-coconut");
  const coconut = document.createElementNS(NS, "ellipse");
  coconut.setAttribute("cx", "100");
  coconut.setAttribute("cy", "32");
  coconut.setAttribute("rx", "16");
  coconut.setAttribute("ry", "20");
  coconut.setAttribute("fill", "url(#coconut-grad)");
  coconut.setAttribute("stroke", "#2A1408");
  coconut.setAttribute("stroke-width", "1.2");
  coconutGroup.appendChild(coconut);
  // Three small dots ("eyes") at the bottom of the coconut
  [-5, 0, 5].forEach((dx) => {
    const eye = document.createElementNS(NS, "circle");
    eye.setAttribute("cx", String(100 + dx));
    eye.setAttribute("cy", "48");
    eye.setAttribute("r", "1.4");
    eye.setAttribute("fill", "#2A1408");
    coconutGroup.appendChild(eye);
  });
  svg.appendChild(coconutGroup);

  // ----- droplets (hidden by default, animated on advance) ------------
  for (let i = 0; i < 3; i++) {
    const drop = document.createElementNS(NS, "circle");
    drop.setAttribute("cx", String(92 + i * 8));
    drop.setAttribute("cy", "20");
    drop.setAttribute("r", "2.4");
    drop.setAttribute("fill", "#FFD08A");
    drop.setAttribute("stroke", "#C9670B");
    drop.setAttribute("stroke-width", "0.4");
    drop.classList.add("kalash-drop");
    drop.style.animationDelay = `${i * 90}ms`;
    svg.appendChild(drop);
  }

  wrap.appendChild(svg);

  const caption = document.createElement("div");
  caption.className = "kalash-caption devanagari";
  caption.textContent = captionFor(completed, total);
  wrap.appendChild(caption);

  host.appendChild(wrap);
  applyProgress(wrap, completed, total);
}

// Sets the water level + full-state styling for the given completed/total.
function applyProgress(wrap, completed, total) {
  const ratio = total > 0 ? Math.max(0, Math.min(1, completed / total)) : 0;
  const span = POT_BASE_Y - POT_TOP_Y;       // 152 px of vertical fill room
  const fillHeight = span * ratio;
  const waterY = POT_BASE_Y - fillHeight;

  const water = wrap.querySelector(".kalash-water");
  if (water) {
    water.setAttribute("y", String(waterY));
    water.setAttribute("height", String(fillHeight));
  }
  const surface = wrap.querySelector(".kalash-water-surface");
  if (surface) {
    surface.setAttribute("cy", String(waterY));
    surface.setAttribute("opacity", ratio > 0.02 ? "1" : "0");
  }

  // Leaves and coconut gently saturate with fill (50% → 100%).
  const leafOpacity = 0.5 + 0.5 * ratio;
  wrap.querySelectorAll(".kalash-leaf").forEach((el) => {
    el.style.opacity = String(leafOpacity);
  });

  // Full-state class enables halo + glow on coconut + saturated leaves.
  wrap.classList.toggle("full", ratio >= 1);
}

// Animate from beforeCount to afterCount, with droplets falling in.
export function animateKalashTo(host, beforeCount, afterCount, total = 18) {
  if (!host) return;
  const wrap = host.querySelector(".kalash-widget");
  if (!wrap) return renderKalash(host, { completed: afterCount, total });

  // Start at "before" so the CSS transition has somewhere to ramp from.
  applyProgress(wrap, beforeCount, total);

  requestAnimationFrame(() => {
    setTimeout(() => {
      applyProgress(wrap, afterCount, total);
      const caption = wrap.querySelector(".kalash-caption");
      if (caption) caption.textContent = captionFor(afterCount, total);
      triggerDroplets(wrap);
    }, 180);
  });
}

function triggerDroplets(wrap) {
  // Re-add the .falling class to restart the CSS animation.
  const drops = wrap.querySelectorAll(".kalash-drop");
  drops.forEach((d) => d.classList.remove("falling"));
  // Force a layout flush so the next add triggers the animation.
  void wrap.offsetWidth;
  const round = `r${++dropCounter}`;
  drops.forEach((d) => {
    d.classList.add("falling");
    d.dataset.round = round;
  });
}

function captionFor(completed, total) {
  if (completed <= 0) return "कलश";
  if (completed >= total) return "पूर्ण कलश";
  return `${toDevNum(completed)} / ${toDevNum(total)}`;
}

// ----- pot path generators ------------------------------------------------
// Outer silhouette: flared rim, narrow neck, bulbous belly, footed base.
function potOuterPath() {
  return [
    "M 62 78",                       // top-left of rim
    "Q 60 92, 70 100",               // shoulder under rim, neck top-left
    "Q 50 110, 38 140",              // upper belly bulge
    "Q 28 180, 60 220",              // lower belly
    "Q 75 232, 100 232",             // base curve left half
    "Q 125 232, 140 220",            // base curve right half
    "Q 172 180, 162 140",            // upper-right belly
    "Q 150 110, 130 100",            // neck top-right
    "Q 140 92, 138 78",              // top-right of rim
    "Z",
  ].join(" ");
}

// Interior path (used for clipping water). Inset ~3px from outer silhouette
// so the water doesn't bleed across the brass stroke.
function potInteriorPath() {
  return [
    "M 66 80",
    "Q 64 92, 73 100",
    "Q 54 110, 42 140",
    "Q 33 180, 63 218",
    "Q 76 229, 100 229",
    "Q 124 229, 137 218",
    "Q 167 180, 158 140",
    "Q 146 110, 127 100",
    "Q 136 92, 134 80",
    "Z",
  ].join(" ");
}

function makeLinearGrad(id, stops) {
  const g = document.createElementNS(NS, "linearGradient");
  g.setAttribute("id", id);
  g.setAttribute("x1", "0"); g.setAttribute("y1", "0");
  g.setAttribute("x2", "0"); g.setAttribute("y2", "1");
  for (const [offset, color] of stops) {
    const s = document.createElementNS(NS, "stop");
    s.setAttribute("offset", `${offset * 100}%`);
    s.setAttribute("stop-color", color);
    g.appendChild(s);
  }
  return g;
}

const DEV_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
export function toDevNum(n) {
  return String(n).split("").map((d) => DEV_DIGITS[Number(d)] ?? d).join("");
}
