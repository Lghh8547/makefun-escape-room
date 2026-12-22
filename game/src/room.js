// room.js — the static facts of the Midnight Archive room: what is where,
// and the numbers the clues point at. All codes derive from these facts.
export const ROOM = {
  title: '午夜檔案室',
  clock: { hour: 8, minute: 15, label: '8:15' },
  plaqueYear: 1962,
  notePrefix: '42',
};

// Drawer combination dial: the clock time, read as three digits (8:15 -> 815).
export const DRAWER_CODE = String(ROOM.clock.hour) + String(ROOM.clock.minute).padStart(2, '0');

// Safe keypad: the torn note's first two digits + the plaque year's last two (42 + 62).
export const SAFE_CODE = ROOM.notePrefix + String(ROOM.plaqueYear).slice(-2);

export const ITEMS = {
  note: { id: 'note', name: '撕下的紙條', desc: '紙條寫著：保險箱密碼前兩位是 42，後兩位問問牆上的牌子。' },
  key: { id: 'key', name: '黃銅鑰匙', desc: '一把沉甸甸的黃銅鑰匙，上面刻著「出口」。' },
};

// Hints, in the order the room needs them. Shown only after the room stalls.
export const HINTS = [
  '牆上的鐘停住了。它的時間，也許就是某個鎖的答案。',
  '抽屜打開了嗎？裡面的紙條只寫了一半，另一半在牆上的銅牌那裡。',
  '保險箱裡有東西。拿到了嗎？出口的門在等一把鑰匙。',
  '黃銅鑰匙在手上了，直接去轉門把吧。',
];

export function hintForStage(stage) {
  if (stage === 'escaped') return '你已經出去了。';
  if (stage === 'safeOpen') return HINTS[3];
  if (stage === 'drawerOpen') return HINTS[1];
  return HINTS[0];
}
