// Level state machine. Builds slots + scrambled tile tray, validates drops.
//
// Two ways to play a tile:
//   1) Drag-and-drop (primary, makeDragController -> handleDropAttempt)
//   2) Tap-tile-then-tap-slot (fallback, ensures the level can always be
//      completed even when drag distance is awkward or touch is finicky)

import { LEVELS, TOTAL_LEVELS, shuffle, getLevel } from "./levels.js";
import { makeDragController } from "./dragdrop.js";
import {
  impactLight, notifyWarning, flashSlotCorrect,
  popTile, shakeTile,
} from "./feedback.js";
import * as sfx from "./sfx.js";
import { toDevNum } from "./parchment.js";

let currentLevelIndex = 0;
let onLevelComplete = null;
let placedCount = 0;
let tokenCount = 0;
let selectedTile = null;

const slotsEl = () => document.getElementById("slots");
const poolEl = () => document.getElementById("pool");

export function startLevel(levelIndex, { onComplete } = {}) {
  currentLevelIndex = levelIndex;
  onLevelComplete = onComplete;
  placedCount = 0;
  clearSelection();

  const level = getLevel(levelIndex);
  const tokens = level.tokens;
  tokenCount = tokens.length;

  const passLabel = level.pass === "word" ? "शब्द" : "अक्षर";
  const lineLabel = `पंक्ति ${toDevNum(level.lineIndex + 1)}`;
  document.getElementById("level-label").textContent =
    `स्तर ${toDevNum(levelIndex + 1)} / ${toDevNum(TOTAL_LEVELS)}`;
  const sub = document.getElementById("level-sub");
  if (sub) sub.textContent = `${lineLabel} · ${passLabel}`;

  document.body.dataset.pass = level.pass;

  // Slots — one per token, in correct order positions.
  const slots = slotsEl();
  slots.innerHTML = "";
  for (let i = 0; i < tokens.length; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.dataset.position = String(i);
    const num = document.createElement("div");
    num.className = "slot-number devanagari";
    num.textContent = toDevNum(i + 1);
    slot.appendChild(num);
    slot.addEventListener("click", onSlotClick);
    slots.appendChild(slot);
  }

  // Tray — scrambled tiles. Each tile knows its target index.
  const pool = poolEl();
  pool.innerHTML = "";
  const dragController = makeDragController({
    onDropAttempt: handleDropAttempt,
    onTap: handleTap,
  });
  const indexed = tokens.map((token, idx) => ({ token, idx }));
  const shuffled = shuffle(indexed);
  for (const { token, idx } of shuffled) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.dataset.idx = String(idx);
    const dev = document.createElement("div");
    dev.className = "tile-devanagari devanagari";
    dev.lang = "sa";
    dev.textContent = token;
    tile.appendChild(dev);
    pool.appendChild(tile);
    dragController.attach(tile);
  }
}

function handleTap(tile) {
  // Tap to pick: highlight the tile so the next slot-tap drops it.
  if (tile.classList.contains("placed")) return;
  if (selectedTile === tile) {
    clearSelection();
    return;
  }
  clearSelection();
  selectedTile = tile;
  tile.classList.add("selected");
  popTile(tile);
  sfx.click();
}

function onSlotClick(e) {
  const slot = e.currentTarget;
  if (!selectedTile) return;
  if (slot.classList.contains("filled")) return;
  const tile = selectedTile;
  clearSelection();
  handleDropAttempt(tile, slot);
}

function clearSelection() {
  if (selectedTile) {
    selectedTile.classList.remove("selected");
    selectedTile = null;
  }
}

function handleDropAttempt(tile, slot) {
  // Dragging is the source of truth — any prior tap-selection on a different
  // tile is no longer relevant.
  if (selectedTile && selectedTile !== tile) clearSelection();
  if (!slot || slot.classList.contains("filled")) {
    shakeTile(tile);
    notifyWarning();
    sfx.buzz();
    return "wrong";
  }
  const tileIdx = Number(tile.dataset.idx);
  const position = Number(slot.dataset.position);
  if (tileIdx !== position) {
    shakeTile(tile);
    notifyWarning();
    sfx.buzz();
    return "wrong";
  }

  slot.appendChild(tile);
  slot.classList.add("filled");
  tile.classList.add("placed");
  tile.classList.remove("selected");
  flashSlotCorrect(slot);
  popTile(tile);
  impactLight();
  sfx.ding();

  placedCount++;
  if (placedCount >= tokenCount) {
    const isFinal = currentLevelIndex === TOTAL_LEVELS - 1;
    const delay = isFinal ? 900 : 600;
    setTimeout(() => onLevelComplete && onLevelComplete(currentLevelIndex), delay);
  }
  return "correct";
}

export function getCurrentLevelIndex() { return currentLevelIndex; }
