// 18 levels: 9 word-pass (lines 1..9) then 9 akshar-pass (lines 1..9).
//
// A level = { pass: 'word'|'akshar', lineIndex: 0..8 } and exposes a tokens[]
// array of strings the player drags into the correct order.

import { LINES } from "./lines.js";
import { splitWords, splitAksharas } from "./akshar.js";

function buildLevels() {
  const word = LINES.map((line, lineIndex) => ({
    pass: "word",
    lineIndex,
    tokens: splitWords(line),
  }));
  const akshar = LINES.map((line, lineIndex) => ({
    pass: "akshar",
    lineIndex,
    tokens: splitAksharas(line),
  }));
  return [...word, ...akshar];
}

export const LEVELS = buildLevels();
export const TOTAL_LEVELS = LEVELS.length; // 18

export function getLevel(levelIndex) {
  return LEVELS[levelIndex];
}

// Fisher-Yates shuffle with anti-cheat: re-rolls up to 5 times if it
// happens to return the original order (matters most for 2-tile levels).
export function shuffle(arr) {
  const a = arr.slice();
  if (a.length <= 1) return a;
  let attempts = 0;
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    attempts++;
  } while (attempts < 5 && a.every((x, i) => x === arr[i]));
  return a;
}
