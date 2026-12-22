// render.js — everything the player sees: the room's state, the toast,
// the overlays, the hint button and the win screen. No game logic lives here.
export function fitStage(stage) {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

export function showToast(toast, text, ms = 4200) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), ms);
}

export function openOverlay(id) {
  for (const el of document.querySelectorAll('.overlay')) el.hidden = true;
  const target = document.getElementById(id);
  if (target) target.hidden = false;
}

export function closeOverlays() {
  for (const el of document.querySelectorAll('.overlay')) el.hidden = true;
}

export function markDrawerOpen(drawer) {
  drawer.classList.add('open');
}

export function markSafeOpen(safe) {
  safe.classList.add('open');
}

export function markDoorUnlocked(door) {
  door.classList.add('unlocked');
}

export function setHintButton(button, available, secondsLeft) {
  if (available) {
    button.disabled = false;
    button.textContent = '提示';
  } else {
    button.disabled = true;
    button.textContent = secondsLeft > 0 ? `提示（${secondsLeft} 秒後）` : '提示（再想想）';
  }
}

export function showWin(winOverlay, winStats, seconds, wrongAttempts) {
  winStats.textContent = `用時 ${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒，輸錯 ${wrongAttempts} 次。`;
  openOverlay('winOverlay');
}
