// pattern: functional core
// Line icons (24 grid, stroke 2, currentColor), drawn once per page as a sprite and used by id.
// One meaning per icon: the list and its rules are in design/README.md, "Icons"
const ICONS = {
  doc: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  archive: '<path d="M3 4h18v4H3z"/><path d="M5 8v12h14V8M10 12h4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  tool: '<path d="M20.4 7.2a5 5 0 0 1-6.6 6.2l-6.7 6.8a2.2 2.2 0 0 1-3.2-3.1l6.8-6.8A5 5 0 0 1 17 3.8l-3.1 3.1.4 2.9 2.9.4z"/>',
  topic: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  term: '<path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/>',
  guide:
    '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h8.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H17"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  chart: '<path d="M3 21h18M7 17v-6M12 17V5M17 17V9"/>',
  diagram:
    '<rect x="2" y="8" width="6" height="8" rx="1"/><rect x="16" y="8" width="6" height="8" rx="1"/><path d="M8 12h7M12 9l3 3-3 3"/>',
  stack: '<path d="M8 7V3h9l4 4v11h-7"/><path d="M3 7h11v14H3z"/>',
  think: '<path d="M4 5h16v11H9l-5 4z"/>',
  decision: '<path d="M16 3h5v5M8 3H3v5M12 22v-8a4 4 0 0 0-1.2-2.8L3 3M14.5 9.5 21 3"/>',
  dollar:
    '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-2.5 1-2.5 2s1 1.6 2.5 2 2.5 1 2.5 2-1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6v2M12 16v2"/>',
  share: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9h9"/>',
  school: '<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5M12 5V2h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.7"/><path d="M4 3.5v5.2h5.2"/>',
  send: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H5v10h14V11h-3"/>',
  download: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5"/><path d="M4 20h16"/>',
  link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.6.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.6 1.6"/><path d="M14 10.5a4.5 4.5 0 0 0-6.6-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 20V4M5 11l7-7 7 7"/>',
  down: '<path d="M12 4v16M5 13l7 7 7-7"/>',
  // ESF draw diagram (adr/20261212-0739-conditions-visuals.md): an act of the Legislature, an official's signed
  // declaration or order, an economic trigger (a trend falling through a threshold; not `down`, which means less)
  capitol: '<path d="M3 21h18M4 21v-6h16v6M8 15v-4h8v4M9.5 11V6h5v5M12 6V2.5M7.5 18v3M12 18v3M16.5 18v3"/>',
  signed:
    '<path d="M14 21H5V3h9l4 4v3"/><path d="M14 3v4h4"/><path d="M7.5 15c.8-1.6 1.7-1.6 2.1 0s1.3 1.6 2.1 0"/><path d="M14 21l.6-2.6 5.2-5.2a1.3 1.3 0 0 1 1.9 1.9l-5.2 5.2z"/>',
  trigger:
    '<path d="M3 13h2M8 13h2M13 13h2M19 13h2"/><path d="M3 5l5 2 4-1 3.5 9L21 19"/><circle cx="14.3" cy="13" r="1.6"/>',
  // where a path stops: flow stop lines and the bills tracker; grey, the maintainer's exception (design/README.md)
  stop: '<path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z" fill="currentColor"/><path d="M7.5 12h9" stroke="var(--stop-bar,#fff)" stroke-width="2.5"/>',
  // a bill, a public hearing, a committee's work session and vote, an Oregon Laws chapter (adr/20261210-1924-one-icon-per-meaning.md)
  bill: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4"/><path d="M10.5 10l-1 7M14.5 10l-1 7M8.5 12h7M8 15h7"/>',
  hearing: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  committee:
    '<circle cx="5" cy="7" r="1.8"/><circle cx="12" cy="7" r="1.8"/><circle cx="19" cy="7" r="1.8"/><path d="M3 14.5v-1a2 2 0 0 1 4 0v1M10 14.5v-1a2 2 0 0 1 4 0v1M17 14.5v-1a2 2 0 0 1 4 0v1"/><path d="M2 14.5h20M5 14.5V21M19 14.5V21"/>',
  law: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5z"/><path d="M5 19.5A2.5 2.5 0 0 0 7.5 22H19v-5"/><path d="M13.6 6.3c-.5-.6-3.1-.8-3.1.6 0 1.6 3.2 1.1 3.2 2.7 0 .9-1 1.3-1.9 1.3"/><path d="M10.4 13.7c.5.6 3.1.8 3.1-.6 0-1.6-3.2-1.1-3.2-2.7 0-.9 1-1.3 1.9-1.3"/>',
  // the bills tracker: a conference committee's members, a bill moving on, time run out (design/README.md)
  conferees:
    '<circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="7" r="2.6"/><path d="M2.5 19c0-4 2-6 4.5-6s4.5 2 4.5 6M12.5 19c0-4 2-6 4.5-6s4.5 2 4.5 6"/>',
  onward: '<path d="M12 21H5V3h10l4 4v4"/><path d="M15 3v4h4"/><path d="M12 16h10M18.5 12.5 22 16l-3.5 3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2.5"/>',
};
export const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONS)
  .map(
    ([k, v]) =>
      `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`,
  )
  .join("")}</svg>`;
export function renderIcon(k, cls = "i") {
  return `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${k}"/></svg>`;
}
