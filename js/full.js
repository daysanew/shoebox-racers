// Full screen. Android and computers can do it from a button. iPhones do not allow it for web pages at all,
// so there the button explains how to add the game to the home screen, which does the same thing.
const page = document.documentElement, enter = page.requestFullscreen || page.webkitRequestFullscreen, leave = document.exitFullscreen || document.webkitExitFullscreen;
const mode = m => matchMedia(`(display-mode: ${m})`).matches;

export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export const canFull = !!enter && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
// opened from a home screen icon: already full screen, so no button is needed
export const installed = navigator.standalone === true || mode('standalone') || (mode('fullscreen') && !isFull());

// must be called from a tap, or the browser refuses
export async function setFull(on) {
  if (!canFull || on === isFull()) return;
  try { await (on ? enter.call(page, { navigationUI: 'hide' }) : leave.call(document)); } catch { /* the browser said no; the game carries on as it was */ }
}
export function onFull(fn) { for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => fn(isFull())); }
