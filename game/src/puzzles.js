// puzzles.js — the two locks of the room: the drawer's 3-digit dial and the
// safe's 4-digit keypad. Pure checks over digit strings; the room's codes
// live in room.js so a clue and its lock can never drift apart.
import { DRAWER_CODE, SAFE_CODE } from './room.js';

export const DRAWER_LENGTH = 3;
export const SAFE_LENGTH = 4;

export function isDrawerCode(input) {
  return String(input).padStart(DRAWER_LENGTH, '0') === DRAWER_CODE;
}

export function isSafeCode(input) {
  return String(input).padStart(SAFE_LENGTH, '0') === SAFE_CODE;
}

// A dial wheel: one digit, wraps 0-9 both ways.
export function spinDigit(value, delta) {
  return (((value + delta) % 10) + 10) % 10;
}

// Keypad entry: append a digit while the code is incomplete, else ignore.
export function appendKeyDigit(current, digit) {
  if (current.length >= SAFE_LENGTH) return current;
  return current + digit;
}
