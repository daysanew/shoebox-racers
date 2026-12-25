const S = (body) => `<svg viewBox="0 0 64 64" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
export const ICONS = {
  turbo: S('<path d="M37 4 12 36h16l-5 24 28-34H34z" fill="#ffc91f"/>'),
  bubble: S('<circle cx="32" cy="32" r="25" fill="#c9f1ff"/><path d="M18 26c2-6 6-9 11-10" fill="none" stroke="#fff" stroke-width="5"/>'),
  marbles: S('<circle cx="20" cy="41" r="14" fill="#3ad0ff"/><circle cx="45" cy="43" r="13" fill="#ff5fa2"/><circle cx="33" cy="19" r="13" fill="#7dff6a"/><path d="M14 37c1-3 3-4 5-5M40 39c1-2 2-3 4-4M28 15c1-2 2-3 4-4" fill="none" stroke="#fff"/>'),
  sock: S('<path d="M22 6h20v28l12 11c4 5 1 13-7 13-4 0-7-2-9-4L24 42c-2-2-2-4-2-6z" fill="#fffaf0"/><path d="M22 6h20v9H22z" fill="#e3262e"/><path d="M22 22h20" stroke="#1767d8" stroke-width="5"/><path d="M41 57c-1-6 3-11 11-12" fill="none" stroke="#e3262e" stroke-width="4"/>'),
  rocket: S('<path d="M23 44l-9 12 14-5zM41 44l9 12-14-5z" fill="#e3262e"/><path d="M32 4c11 9 14 24 10 42H22C18 28 21 13 32 4z" fill="#dfe6ee"/><circle cx="32" cy="24" r="6" fill="#3ad0ff"/><path d="M27 49c0 6 5 11 5 11s5-5 5-11z" fill="#ff9a2e"/>'),
};
export const UI = {
  games: '<svg viewBox="0 0 24 24"><g stroke="#2b1d14" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="2.25" fill="#ff5d7a"/><rect x="13" y="3" width="8" height="8" rx="2.25" fill="#ffd23e"/><rect x="3" y="13" width="8" height="8" rx="2.25" fill="#3fcf6e"/><rect x="13" y="13" width="8" height="8" rx="2.25" fill="#4fb8ff"/></g></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="#2b1d14" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  small: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="#2b1d14" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 14V3M8 6.500 12 2.500l4 4M8 10H5v11h14V10h-3" fill="none" stroke="#1767d8" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.600 2 .8L19 4l2.800 2.800-1.400 2.400.8 2L24 12v0l-2.800.8-.8 2 1.400 2.400L19 20l-2.400-1.400-2 .8L14 22h-4l-.6-2.600-2-.8L5 20l-2.800-2.800 1.400-2.400-.8-2L0 12l2.800-.8.8-2L2.200 6.800 5 4l2.400 1.400 2-.8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill-rule="evenodd"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15.500 3.500 7 12l8.500 8.500" fill="none" stroke="#2b1d14" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  horn: '<svg viewBox="0 0 64 64" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round"><path d="M6 26v12h12l22 15V11L18 26z" fill="#ffc91f"/><path d="M48 22c5 6 5 14 0 20M54 14c9 11 9 25 0 36" fill="none" stroke-linecap="round" stroke-width="4"/></svg>',
};
