// Small flat pictures of the tools, drawn like cut paper. 32 x 32.
const K = '#22313a', R = '#e23d2e', Y = '#ffc933', G = '#8b98a0', W = '#fffdf6', B = '#2f6fd6', N = '#c79a63';
const s = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true" stroke="${K}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">${d}</svg>`;
export const ICON = {
  charge: s(`<path d="M15 16v13" stroke-width="2.4"/><circle cx="15" cy="10" r="7.2" fill="${R}"/><path d="M11 7.5a4 4 0 0 1 3-2.4" stroke="${W}"/><path d="M17 18h10l-2.6 3L27 24H17z" fill="${W}"/>`),
  bang: s(`<path d="M16 2l3.2 7.4 7.2-3.6-2.6 7.6L31 16l-7.4 3 2.8 7.4-7.6-3L16 30l-3-6.6-7.4 3 2.6-7.6L1 16l7.2-2.8L5.4 5.8l7.6 3.4z" fill="${Y}"/><circle cx="16" cy="16" r="4.2" fill="${R}"/>`),
  tape: s(`<path d="M6 5v22M26 5v22M4 5h24" stroke-width="2.6"/><path d="M6 13h20" stroke="${B}" stroke-width="4"/><path d="M14 27V13h4v14z" fill="${R}"/><path d="M4 28h24"/>`),
  fuse: s(`<circle cx="13" cy="19" r="9.5" fill="${W}"/><path d="M13 13v6l4 3" stroke-width="2.4"/><path d="M20 12c2-4 5-2 6-6"/><path d="M26 2.5v2M29.5 5.5h-2M23.4 3.6l1 1.2" stroke="${R}" stroke-width="2.4"/>`),
  saw: s(`<path d="M3 13h19v8l-3 2.4-3-2.4-3 2.4-3-2.4-3 2.4L3 21z" fill="${G}"/><path d="M22 11h7v10l-7 2z" fill="${N}"/><path d="M3 13h19v-3H3z" fill="${K}"/>`),
  winch: s(`<circle cx="21" cy="18" r="8" fill="${Y}"/><circle cx="21" cy="18" r="3" fill="${W}"/><path d="M15 12.6L3 5M9 29h22M15 24l-3 5M27 24l3 5"/><path d="M3 5l0 5" stroke-width="3"/>`),
  ball: s(`<path d="M27 2L15 13" stroke-dasharray="2.4 2.6" stroke-width="2.6"/><circle cx="12" cy="20" r="9.2" fill="${K}"/><path d="M6.6 17a6 6 0 0 1 3.6-3.6" stroke="${W}"/>`),
  mat: s(`<path d="M4 27V12c4 3 8-3 12 0s8-3 12 0v15c-4-3-8 3-12 0s-8 3-12 0z" fill="${B}"/><path d="M10 12.6v14M16 12v15M22 11.4v14" stroke="${W}" stroke-width="1.4"/>`),
  card: s(`<rect x="3" y="7" width="26" height="18" rx="1.6" fill="${W}"/><circle cx="10" cy="14.4" r="3" fill="${Y}"/><path d="M5.6 21.6c1-3 7.8-3 8.8 0M18 13h8M18 17h8M18 21h5"/>`),
  magnet: s(`<path d="M6 4h6v13a4 4 0 0 0 8 0V4h6v13a10 10 0 0 1-20 0z" fill="${R}"/><path d="M6 4h6v5H6zM20 4h6v5h-6z" fill="${W}"/>`),
  crew: s(`<path d="M6 27c0-8 20-8 20 0z" fill="${B}"/><circle cx="16" cy="14.6" r="6" fill="#f0c49a"/><path d="M8 13a8 8 0 0 1 16 0z" fill="${Y}"/><path d="M6.6 13h18.800M16 5v4"/>`),
  truck: s(`<path d="M2 9h17v13H2z" fill="${N}"/><path d="M19 13h6l5 5v4H19z" fill="${R}"/><path d="M22 15.500h2.600L27 18h-5z" fill="${W}"/><circle cx="8.5" cy="23.5" r="3.2" fill="${W}"/><circle cx="24" cy="23.5" r="3.2" fill="${W}"/>`),
  moon: s(`<path d="M22 21.600A11 11 0 0 1 12.4 5 11.4 11.4 0 1 0 27 19.400a10 10 0 0 1-5 2.200z" fill="${Y}"/><path d="M24 4v6M21 7h6" stroke="${B}"/>`),
  gear: s(`<path d="M13.5 3h5l.8 3.6 3 1.7 3.5-1.1 2.5 4.3-2.7 2.500v3.900l2.7 2.5-2.5 4.3-3.5-1.1-3 1.7-.8 3.700h-5l-.8-3.7-3-1.7-3.5 1.1-2.5-4.3 2.7-2.500V14l-2.7-2.5 2.5-4.3 3.5 1.1 3-1.700z" fill="${W}"/><circle cx="16" cy="16" r="4.2" fill="${G}"/>`),
  slow: s(`<path d="M5 23c0-13 18-13 18 0z" fill="#6bbf59"/><path d="M23 21c1-5 7-6 7-1 0 3-4 3-7 3H4"/><path d="M8 23v4M19 23v4M10 17l4 3 4-4"/>`),
  redo: s(`<path d="M25 12A10.5 10.5 0 1 0 26.5 19" stroke-width="3"/><path d="M27 4v9h-9" stroke-width="3"/>`),
  office: s(`<path d="M4 28V13L16 4l12 9v15z" fill="${W}"/><path d="M12 28v-9h8v9z" fill="${B}"/><path d="M2 14L16 3.5 30 14" stroke-width="2.6"/>`),
  sound: s(`<path d="M4 12h6l7-6v20l-7-6H4z" fill="${W}"/><path d="M21 11.500c2.6 2.6 2.6 6.4 0 9M24.5 8c4.6 4.6 4.6 11.4 0 16"/>`),
  mute: s(`<path d="M4 12h6l7-6v20l-7-6H4z" fill="${W}"/><path d="M21 12l8 8M29 12l-8 8" stroke="${R}" stroke-width="2.8"/>`),
  flat: s(`<path d="M3 26h26M5 26l5-4 4 2 5-4 8 6z" fill="${N}"/><path d="M16 3v11M11.5 10l4.5 5 4.5-5" stroke="${R}" stroke-width="3"/>`),
  safe: s(`<path d="M16 28C2 19 4 7 11 7c3 0 5 3 5 4 0-1 2-4 5-4 7 0 9 12-5 21z" fill="${R}"/>`),
  thrift: s(`<path d="M15 14v14" stroke-width="2.4"/><circle cx="15" cy="9" r="6" fill="${R}"/><path d="M20 21h9M24.5 16.500v9" stroke="none"/><path d="M19 22l3.6 4L30 17" stroke="#2c9a4b" stroke-width="3.6"/>`),
  lock: s(`<path d="M9 15V10a7 7 0 0 1 14 0v5"/><rect x="6" y="15" width="20" height="13" rx="2" fill="${Y}"/>`),
};
