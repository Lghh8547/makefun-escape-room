// main.js — 午夜檔案室: boot, state machine, input wiring, the hint stall
// timer, screenshot states (?shot=) and the end-to-end self-test (?selftest=1).
import { ROOM, ITEMS, hintForStage } from './room.js';
import { DRAWER_LENGTH, SAFE_LENGTH, isDrawerCode, isSafeCode, spinDigit, appendKeyDigit } from './puzzles.js';
import { createInventory, addItem, hasItem, renderInventory } from './inventory.js';
import { fitStage, showToast, openOverlay, closeOverlays, markDrawerOpen, markSafeOpen, markDoorUnlocked, setHintButton, showWin } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const HINT_STALL_MS = 45000;
const HINT_WRONG_ATTEMPTS = 3;

const state = {
  stage: 'start', // start -> drawerOpen -> safeOpen -> escaped
  inventory: createInventory(),
  dialDigits: [0, 0, 0],
  keypadEntry: '',
  wrongAttempts: 0,
  hintAvailable: false,
  startedAt: Date.now(),
  lastProgressAt: Date.now(),
  moves: 0,
};

const $ = (id) => document.getElementById(id);
const els = {
  stage: $('stage'), toast: $('toast'), hintBtn: $('hintBtn'), muteBtn: $('muteBtn'),
  clock: $('clock'), plaque: $('plaque'), shelf: $('shelf'), safe: $('safe'),
  door: $('door'), drawer: $('drawer'), invItems: $('invItems'),
  dialError: $('dialError'), keyError: $('keyError'), keypadDisplay: $('keypadDisplay'),
  winStats: $('winStats'), status: $('status'),
};

function progress() {
  state.lastProgressAt = Date.now();
  state.hintAvailable = false;
  refreshHintButton();
}

function refreshHintButton() {
  const elapsed = Date.now() - state.lastProgressAt;
  const secondsLeft = Math.max(0, Math.ceil((HINT_STALL_MS - elapsed) / 1000));
  setHintButton(els.hintBtn, state.hintAvailable, secondsLeft);
}

function checkHintUnlock() {
  if (state.hintAvailable || state.stage === 'escaped') return;
  const stalled = Date.now() - state.lastProgressAt >= HINT_STALL_MS;
  if (stalled || state.wrongAttempts >= HINT_WRONG_ATTEMPTS) {
    state.hintAvailable = true;
    refreshHintButton();
    showToast(els.toast, '你想了一會兒，提示按鈕亮了。');
  }
}

function renderDial() {
  for (let i = 0; i < DRAWER_LENGTH; i++) $(`dial${i}`).textContent = state.dialDigits[i];
}

function renderKeypad() {
  const shown = state.keypadEntry.split('').join(' ');
  const rest = Array(SAFE_LENGTH - state.keypadEntry.length).fill('_').join(' ');
  els.keypadDisplay.textContent = [shown, rest].filter(Boolean).join(' ');
}

function tryDialCode() {
  state.moves++;
  const code = state.dialDigits.join('');
  if (isDrawerCode(code)) {
    state.stage = 'drawerOpen';
    markDrawerOpen(els.drawer);
    sfx.unlock();
    progress();
    closeOverlays();
    openOverlay('noteOverlay');
    showToast(els.toast, '喀噠——抽屜開了。裡面有一張撕下的紙條。');
  } else {
    state.wrongAttempts++;
    els.dialError.textContent = `不對。${code} 打不開這把鎖。`;
    sfx.error();
    checkHintUnlock();
  }
}

function tryKeypadCode() {
  state.moves++;
  if (state.keypadEntry.length < SAFE_LENGTH) {
    els.keyError.textContent = '還差幾位數字。';
    return;
  }
  if (isSafeCode(state.keypadEntry)) {
    state.stage = 'safeOpen';
    markSafeOpen(els.safe);
    addItem(state.inventory, ITEMS.key);
    renderInventory(state.inventory, els.invItems);
    sfx.unlock();
    progress();
    closeOverlays();
    showToast(els.toast, '保險箱開了！裡面有一把黃銅鑰匙，已經收進物品欄。');
  } else {
    state.wrongAttempts++;
    els.keyError.textContent = `${state.keypadEntry} 不對。`;
    state.keypadEntry = '';
    renderKeypad();
    sfx.error();
    checkHintUnlock();
  }
}

function takeNoteItem() {
  addItem(state.inventory, ITEMS.note);
  renderInventory(state.inventory, els.invItems);
  closeOverlays();
  sfx.click();
  progress();
  showToast(els.toast, '紙條收進物品欄了。');
}

function tryDoor() {
  state.moves++;
  if (!hasItem(state.inventory, 'key')) {
    sfx.error();
    showToast(els.toast, '門鎖住了。鑰匙孔在等一把鑰匙——保險箱裡也許有。');
    return false;
  }
  state.stage = 'escaped';
  markDoorUnlocked(els.door);
  sfx.door();
  setTimeout(() => sfx.win(), 400);
  const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
  showWin($('winOverlay'), els.winStats, seconds, state.wrongAttempts);
  progress();
  return true;
}

function wireRoom() {
  els.clock.addEventListener('click', () => {
    sfx.click();
    showToast(els.toast, `牆上的鐘停在 ${ROOM.clock.label}。時針指著 8，分針指著 3。`);
  });
  els.plaque.addEventListener('click', () => {
    sfx.click();
    showToast(els.toast, `銅牌上刻著：檔案室始於 ${ROOM.plaqueYear} 年。`);
  });
  els.shelf.addEventListener('click', () => { sfx.click(); openOverlay('bookOverlay'); });
  els.drawer.addEventListener('click', () => {
    sfx.click();
    if (state.stage === 'start') {
      els.dialError.textContent = '';
      renderDial();
      openOverlay('dialOverlay');
    } else if (!hasItem(state.inventory, 'note')) {
      openOverlay('noteOverlay');
    } else {
      showToast(els.toast, '抽屜空了，只剩一張舊的襯紙。');
    }
  });
  els.safe.addEventListener('click', () => {
    sfx.click();
    if (state.stage === 'drawerOpen' || state.stage === 'start') {
      els.keyError.textContent = '';
      state.keypadEntry = '';
      renderKeypad();
      openOverlay('keypadOverlay');
    } else {
      showToast(els.toast, '保險箱空了。');
    }
  });
  els.door.addEventListener('click', () => tryDoor());
  els.invItems.addEventListener('click', (event) => {
    const chip = event.target.closest('.inv-item');
    if (!chip) return;
    const item = state.inventory.items.find((entry) => entry.id === chip.dataset.itemId);
    if (item) showToast(els.toast, `${item.name}：${item.desc}`);
  });
}

function wireOverlays() {
  for (const btn of document.querySelectorAll('.dial-up')) {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.digit);
      state.dialDigits[i] = spinDigit(state.dialDigits[i], 1);
      renderDial();
      sfx.tick();
    });
  }
  for (const btn of document.querySelectorAll('.dial-down')) {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.digit);
      state.dialDigits[i] = spinDigit(state.dialDigits[i], -1);
      renderDial();
      sfx.tick();
    });
  }
  $('dialTry').addEventListener('click', tryDialCode);
  $('dialClose').addEventListener('click', () => { closeOverlays(); sfx.click(); });
  for (const btn of document.querySelectorAll('[data-key]')) {
    btn.addEventListener('click', () => {
      state.keypadEntry = appendKeyDigit(state.keypadEntry, btn.dataset.key);
      renderKeypad();
      sfx.tick();
    });
  }
  $('keyClear').addEventListener('click', () => { state.keypadEntry = ''; renderKeypad(); sfx.click(); });
  $('keyEnter').addEventListener('click', tryKeypadCode);
  $('keyClose').addEventListener('click', () => { closeOverlays(); sfx.click(); });
  $('noteTake').addEventListener('click', takeNoteItem);
  $('noteClose').addEventListener('click', () => { closeOverlays(); sfx.click(); });
  $('bookClose').addEventListener('click', () => { closeOverlays(); sfx.click(); });
  $('winRestart').addEventListener('click', () => window.location.reload());
}

function wireTopbar() {
  els.hintBtn.addEventListener('click', () => {
    if (!state.hintAvailable) return;
    sfx.click();
    showToast(els.toast, `提示：${hintForStage(state.stage)}`);
  });
  els.muteBtn.addEventListener('click', () => {
    const muted = toggleMute();
    els.muteBtn.textContent = muted ? '✕' : '♪';
    els.muteBtn.setAttribute('aria-label', muted ? '取消靜音' : '靜音');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeOverlays();
    if (event.key === 'Enter' && !$('dialOverlay').hidden) tryDialCode();
    if (event.key === 'Enter' && !$('keypadOverlay').hidden) tryKeypadCode();
    if (/^[0-9]$/.test(event.key) && !$('keypadOverlay').hidden) {
      state.keypadEntry = appendKeyDigit(state.keypadEntry, event.key);
      renderKeypad();
      sfx.tick();
    }
  });
}

// Screenshot states: real renders of the game at each beat, for shots.
function applyShotParam() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot === 'drawer') {
    state.stage = 'drawerOpen';
    markDrawerOpen(els.drawer);
    openOverlay('noteOverlay');
  } else if (shot === 'keypad') {
    state.stage = 'drawerOpen';
    markDrawerOpen(els.drawer);
    addItem(state.inventory, ITEMS.note);
    renderInventory(state.inventory, els.invItems);
    openOverlay('keypadOverlay');
  } else if (shot === 'end') {
    state.stage = 'escaped';
    markDrawerOpen(els.drawer);
    markSafeOpen(els.safe);
    markDoorUnlocked(els.door);
    addItem(state.inventory, ITEMS.note);
    addItem(state.inventory, ITEMS.key);
    renderInventory(state.inventory, els.invItems);
    showWin($('winOverlay'), els.winStats, 214, 1);
  }
}

// End-to-end self-test: drives the real handlers through the whole chain
// and reports PASS/FAIL in the title and the status line.
function runSelfTest() {
  const failures = [];
  const check = (name, ok) => { if (!ok) failures.push(name); };
  check('wrong drawer code rejected', !isDrawerCode('000'));
  check('wrong safe code rejected', !isSafeCode('0000'));
  check('drawer code is 815', isDrawerCode('815'));
  check('safe code is 4262', isSafeCode('4262'));
  state.dialDigits = [8, 1, 5];
  tryDialCode();
  check('drawer opens', state.stage === 'drawerOpen');
  takeNoteItem();
  check('note collected', hasItem(state.inventory, 'note'));
  state.keypadEntry = '4262';
  tryKeypadCode();
  check('safe opens', state.stage === 'safeOpen');
  check('key collected', hasItem(state.inventory, 'key'));
  const escaped = tryDoor();
  check('door opens with key', escaped && state.stage === 'escaped');
  const result = failures.length === 0 ? 'SELFTEST PASS' : `SELFTEST FAIL: ${failures.join('; ')}`;
  document.title = result;
  els.status.textContent = result;
}

function boot() {
  fitStage(els.stage);
  window.addEventListener('resize', () => fitStage(els.stage));
  renderInventory(state.inventory, els.invItems);
  renderDial();
  renderKeypad();
  wireRoom();
  wireOverlays();
  wireTopbar();
  setInterval(() => { checkHintUnlock(); refreshHintButton(); }, 1000);
  applyShotParam();
  const params = new URLSearchParams(window.location.search);
  if (params.has('selftest')) setTimeout(runSelfTest, 300);
  showToast(els.toast, '午夜十二點，檔案室的門在身後鎖上了。找找出去的辦法。', 6000);
}

boot();
