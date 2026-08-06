'use client';

export function hapticLight() {
  try { navigator.vibrate?.(10); } catch {}
}
export function hapticMedium() {
  try { navigator.vibrate?.(20); } catch {}
}
export function hapticSuccess() {
  try { navigator.vibrate?.([10, 30, 10]); } catch {}
}
export function hapticError() {
  try { navigator.vibrate?.([20, 40, 20]); } catch {}
}
