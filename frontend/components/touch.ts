/**
 * True on a device whose only pointer is a finger (phones, most tablets).
 * Screen copy uses it so a phone is never told to "press any key" or "Esc".
 * Call it on the client only (in an effect or a client-only component).
 */
export function isTouchOnly(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
}
