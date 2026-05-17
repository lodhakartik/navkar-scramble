// Bootstrap: load progress, route to first screen, wire global buttons.

import { startLevel } from "./game.js";
import { TOTAL_LEVELS, LEVELS } from "./levels.js";
import { LINES } from "./lines.js";
import { getProgress, setProgress } from "./storage.js";
import { renderKalash, animateKalashTo, toDevNum } from "./kalash.js";
import * as sfx from "./sfx.js";
import { bumpPlayCount } from "./counter.js";

const $ = (id) => document.getElementById(id);
const setScreen = (name) => { document.body.dataset.screen = name; };

let progress = null;

async function boot() {
  progress = await getProgress();
  sfx.setMuted(!!progress.muted);

  $("btn-start").addEventListener("click", onStart);
  $("btn-home").addEventListener("click", () => { renderIntroKalash(); setScreen("intro"); });
  $("btn-levels").addEventListener("click", showLevelSelect);
  $("btn-levels-back").addEventListener("click", () => setScreen("intro"));
  $("btn-next").addEventListener("click", onNext);
  $("btn-replay").addEventListener("click", onReplay);
  $("btn-mute").addEventListener("click", toggleMute);
  updateMuteButton();

  renderIntroKalash();
  setScreen("intro");
  hideNativeSplash();
  showPlayCount();

  // Dev shortcut: ?go=N (1-indexed) jumps straight into level N
  const m = location.search.match(/[?&]go=(\d+)/);
  if (m) {
    const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Number(m[1]))) - 1;
    progress.currentLevel = lvl;
    setScreen("puzzle");
    startLevel(lvl, { onComplete: onLevelComplete });
    const fillMatch = location.search.match(/[?&]fill=(\d+)/);
    if (fillMatch) {
      const k = Math.max(0, Number(fillMatch[1]));
      requestAnimationFrame(() => devFillSlots(k));
    }
  }
}

function devFillSlots(k) {
  const slots = document.querySelectorAll("#slots .slot");
  for (let i = 0; i < k && i < slots.length; i++) {
    const slot = slots[i];
    const pos = Number(slot.dataset.position);
    const tile = document.querySelector(`#pool .tile[data-idx="${pos}"]`);
    if (tile) {
      slot.appendChild(tile);
      slot.classList.add("filled");
      tile.classList.add("placed");
    }
  }
}

function renderIntroKalash() {
  const completedCount = (progress.completed || []).length;
  renderKalash($("intro-kalash"), { completed: completedCount, total: TOTAL_LEVELS });

  const startBtn = $("btn-start");
  if (progress.masteredOnce) startBtn.textContent = "फिर खेलें"; // play again
  else if (progress.currentLevel > 0) startBtn.textContent = "जारी रखें"; // continue
  else startBtn.textContent = "आरम्भ"; // begin
}

async function showPlayCount() {
  const el = $("play-count");
  if (!el) return;
  el.textContent = "\uD83C\uDF38 …";
  const count = await bumpPlayCount();
  if (count == null) {
    el.textContent = "\uD83C\uDF38 नया खेल";
    return;
  }
  el.textContent = `\uD83C\uDF38 ${toDevNum(count)} बच्चों ने खेला`;
}

function hideNativeSplash() {
  const ss = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SplashScreen;
  if (ss && ss.hide) ss.hide().catch(() => {});
}

async function onStart() {
  await sfx.unlock();
  if (progress.masteredOnce) fullReset();
  const idx = clampLevel(progress.currentLevel);
  setScreen("puzzle");
  startLevel(idx, { onComplete: onLevelComplete });
}

function fullReset() {
  progress.completed = [];
  progress.masteredOnce = false;
  progress.currentLevel = 0;
  setProgress(progress);
}

function clampLevel(i) {
  if (typeof i !== "number" || i < 0) return 0;
  if (i >= TOTAL_LEVELS) return 0;
  return i;
}

async function onLevelComplete(levelIndex) {
  if (!progress.completed.includes(levelIndex)) {
    progress.completed.push(levelIndex);
  }
  const nextIndex = levelIndex + 1;
  const isFinal = nextIndex >= TOTAL_LEVELS;
  progress.currentLevel = isFinal ? 0 : nextIndex;
  if (isFinal) progress.masteredOnce = true;
  await setProgress(progress);

  const completedBefore = progress.completed.length - 1;
  const completedAfter = progress.completed.length;

  if (isFinal) {
    renderKalash($("final-kalash"), { completed: TOTAL_LEVELS - 1, total: TOTAL_LEVELS });
    fillFinalMantra();
    setScreen("final");
    setTimeout(() => animateKalashTo($("final-kalash"), TOTAL_LEVELS - 1, TOTAL_LEVELS), 300);
    sfx.chime();
    setTimeout(() => sfx.bell(), 700);
  } else {
    $("win-subtitle").textContent =
      `स्तर ${toDevNum(levelIndex + 1)} सम्पूर्ण`;
    renderKalash($("win-kalash"), { completed: completedBefore, total: TOTAL_LEVELS });
    setScreen("win");
    setTimeout(() => animateKalashTo($("win-kalash"), completedBefore, completedAfter), 250);
    sfx.chime();
  }
}

function fillFinalMantra() {
  const host = $("final-mantra");
  if (!host) return;
  host.innerHTML = "";
  LINES.forEach((line, i) => {
    const row = document.createElement("div");
    row.className = "mantra-line devanagari";
    row.style.setProperty("--i", String(i));
    row.textContent = line;
    host.appendChild(row);
  });
}

function onNext() {
  setScreen("puzzle");
  startLevel(progress.currentLevel, { onComplete: onLevelComplete });
}

function onReplay() {
  fullReset();
  setScreen("puzzle");
  startLevel(0, { onComplete: onLevelComplete });
}

function toggleMute() {
  progress.muted = !progress.muted;
  sfx.setMuted(progress.muted);
  setProgress(progress);
  updateMuteButton();
  if (!progress.muted) sfx.click();
}

function updateMuteButton() {
  const btn = $("btn-mute");
  if (!btn) return;
  btn.textContent = progress.muted ? "🔇" : "🔔";
  btn.setAttribute("aria-label", progress.muted ? "Unmute" : "Mute");
}

function showLevelSelect() {
  const grid = $("level-grid");
  grid.innerHTML = "";
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const level = LEVELS[i];
    const card = document.createElement("button");
    card.className = `level-card pass-${level.pass}`;
    const title = document.createElement("div");
    title.className = "level-card-num devanagari";
    title.textContent = toDevNum(i + 1);
    const meta = document.createElement("div");
    meta.className = "level-card-meta devanagari";
    meta.textContent = `${level.pass === "word" ? "शब्द" : "अक्षर"} · पं ${toDevNum(level.lineIndex + 1)}`;
    card.appendChild(title);
    card.appendChild(meta);

    const completed = progress.completed.includes(i);
    const unlocked = progress.masteredOnce || i <= progress.currentLevel || completed;
    if (!unlocked) card.classList.add("locked");
    if (completed) card.classList.add("completed");
    card.disabled = !unlocked;
    card.addEventListener("click", async () => {
      await sfx.unlock();
      setScreen("puzzle");
      startLevel(i, { onComplete: onLevelComplete });
    });
    grid.appendChild(card);
  }
  setScreen("levels");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
