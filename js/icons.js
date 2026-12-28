const S = (body) => `<svg viewBox="0 0 64 64" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
export const ICONS = {
  turbo: S('<path d="M37 4 12 36h16l-5 24 28-34H34z" fill="#ffc91f"/>'),
  bubble: S('<circle cx="32" cy="32" r="25" fill="#c9f1ff"/><path d="M18 26c2-6 6-9 11-10" fill="none" stroke="#fff" stroke-width="5"/>'),
  marbles: S('<circle cx="20" cy="41" r="14" fill="#3ad0ff"/><circle cx="45" cy="43" r="13" fill="#ff5fa2"/><circle cx="33" cy="19" r="13" fill="#7dff6a"/><path d="M14 37c1-3 3-4 5-5M40 39c1-2 2-3 4-4M28 15c1-2 2-3 4-4" fill="none" stroke="#fff"/>'),
  sock: S('<path d="M22 6h20v28l12 11c4 5 1 13-7 13-4 0-7-2-9-4L24 42c-2-2-2-4-2-6z" fill="#fffaf0"/><path d="M22 6h20v9H22z" fill="#e3262e"/><path d="M22 22h20" stroke="#1767d8" stroke-width="5"/><path d="M41 57c-1-6 3-11 11-12" fill="none" stroke="#e3262e" stroke-width="4"/>'),
  rocket: S('<path d="M23 44l-9 12 14-5zM41 44l9 12-14-5z" fill="#e3262e"/><path d="M32 4c11 9 14 24 10 42H22C18 28 21 13 32 4z" fill="#dfe6ee"/><circle cx="32" cy="24" r="6" fill="#3ad0ff"/><path d="M27 49c0 6 5 11 5 11s5-5 5-11z" fill="#ff9a2e"/>'),
  magnet: S('<path d="M8 12h15v22a9 9 0 0 0 18 0V12h15v22a24 24 0 0 1-48 0z" fill="#e3262e"/><path d="M8 12h15v10H8zM41 12h15v10H41z" fill="#e9eef4"/>'),
  shrink: S('<rect x="27" y="27" width="10" height="10" rx="2" fill="#7dff6a"/><path d="M5 5l14 14m0-10v10H9M59 5 45 19m0-10v10h10M5 59l14-14m-10 0h10v10M59 59 45 45m10 0H45v10" fill="none" stroke-width="6"/>'),
};
// pictures for the sticker book, on top of the item pictures above
export const ART = {
  ...ICONS,
  flag: S('<path d="M14 58V6" stroke-width="5"/><path d="M16 8h36v26H16z" fill="#fff"/><path d="M16 8h9v9h-9zM34 8h9v9h-9zM25 17h9v9h-9zM43 17h9v9h-9zM16 26h9v8h-9zM34 26h9v8h-9z" fill="#2b1d14" stroke="none"/>'),
  star: S('<path d="M32 5l8 18 19 2-14 13 4 20-17-10-17 10 4-20L5 25l19-2z" fill="#ffdf5a"/>'),
  spin: S('<path d="M52 32a20 20 0 1 1-7-15" fill="none" stroke-width="8"/><path d="M52 32a20 20 0 1 1-7-15" fill="none" stroke="#fff" stroke-width="4"/><path d="M36 20l18 1-1-17z" fill="#fff"/>'),
  coin: S('<circle cx="32" cy="32" r="25" fill="#ffc52e"/><circle cx="32" cy="32" r="16" fill="#ffdf6b"/>'),
  box: S('<path d="M8 26h48v30H8z" fill="#d8a767"/><path d="M4 14h56v13H4z" fill="#efc88c"/><path d="M27 50v-1M22 37c1-9 19-8 15 1-2 4-7 3-8 7" fill="none" stroke-width="5"/>'),
  spring: S('<path d="M12 58h40M16 50l32-7-32-7 32-7-32-7" fill="none" stroke-width="5"/><path d="M10 10h44v10H10z" fill="#ff5a4a"/>'),
  cat: S('<path d="M10 8l14 9h16l14-9v26c0 14-10 22-22 22S10 48 10 34z" fill="#ffb052"/><path d="M23 32v3M41 32v3M29 42l3 3 3-3M4 36l10 3M4 47l10-2M60 36l-10 3M60 47l-10-2" fill="none"/>'),
  house: S('<path d="M12 30v28h40V30" fill="#fff3da"/><path d="M4 33 32 8l28 25" fill="#e3262e"/><path d="M26 58V42h12v16" fill="#1767d8"/>'),
  back: S('<path d="M58 40c0-15-12-22-28-22V6L6 26l24 20V34c12 0 20 3 28 16z" fill="#fff"/>'),
  clock: S('<path d="M26 4h12v8H26z" fill="#c9d2da"/><circle cx="32" cy="36" r="23" fill="#fff"/><path d="M32 36V21M32 36l10 6" stroke-width="5" fill="none"/>'),
  ghost: S('<path d="M12 58V28a20 20 0 0 1 40 0v30l-8-7-6 7-6-7-6 7-6-7z" fill="#f4f8ff"/><path d="M25 27v5M39 27v5M29 40h6" stroke-width="5" fill="none"/>'),
  cup: S('<path d="M16 8h32v14c0 11-7 18-16 18S16 33 16 22z" fill="#ffc52e"/><path d="M16 12H6c0 12 4 17 12 17M48 12h10c0 12-4 17-12 17" fill="none" stroke-width="4"/><path d="M32 40v9M20 57h24v-7H20z" fill="#a87a44"/>'),
  wheel: S('<circle cx="32" cy="32" r="26" fill="#33333b"/><circle cx="32" cy="32" r="15" fill="#e9eef4"/><path d="M32 17v30M17 32h30" stroke-width="4"/>'),
};
export const UI = {
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/></svg>',
  games: '<svg viewBox="0 0 24 24"><g stroke="#2b1d14" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="2.25" fill="#ff5d7a"/><rect x="13" y="3" width="8" height="8" rx="2.25" fill="#ffd23e"/><rect x="3" y="13" width="8" height="8" rx="2.25" fill="#3fcf6e"/><rect x="13" y="13" width="8" height="8" rx="2.25" fill="#4fb8ff"/></g></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="#2b1d14" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  small: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="#2b1d14" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 14V3M8 6.500 12 2.500l4 4M8 10H5v11h14V10h-3" fill="none" stroke="#1767d8" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.600 2 .8L19 4l2.800 2.800-1.400 2.400.8 2L24 12v0l-2.800.8-.8 2 1.400 2.400L19 20l-2.400-1.400-2 .8L14 22h-4l-.6-2.600-2-.8L5 20l-2.800-2.800 1.400-2.400-.8-2L0 12l2.800-.8.8-2L2.200 6.800 5 4l2.400 1.400 2-.8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill-rule="evenodd"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15.500 3.500 7 12l8.500 8.500" fill="none" stroke="#2b1d14" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  horn: '<svg viewBox="0 0 64 64" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round"><path d="M6 26v12h12l22 15V11L18 26z" fill="#ffc91f"/><path d="M48 22c5 6 5 14 0 20M54 14c9 11 9 25 0 36" fill="none" stroke-linecap="round" stroke-width="4"/></svg>',
};
