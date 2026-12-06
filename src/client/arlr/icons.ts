// Interface icons drawn in the board's own style (dark outline, warm fills), in place of emoji: an emoji is drawn by
// each system's font (a different flame on iPhone, Android and Windows) and looks pasted onto the parchment.
// resources.ts swaps the listed emoji in visible text for these drawings on every render (the same pass that draws the
// coin); attributes (tooltips) and anything sent to Reddit (comments, share text) keep the plain characters.
const O = '#1d1409';
const svg = (body: string, vb = '0 0 24 24') => `<svg class="ic" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

export const ICONS: Record<string, string> = {
  // the Senate's decree: a scroll with rolled ends
  scroll: svg(`<path d="M6 4h11a2 2 0 0 1 2 2v11H8a2 2 0 0 1-2-2z" fill="#f3e2b8" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 17a2 2 0 1 1-4 0V6a2 2 0 0 1 4 0" fill="#e2c88e" stroke="${O}" stroke-width="1.3"/><path d="M17 17h2a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3" fill="#e2c88e" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M10 8.5h6M10 11h6M10 13.5h4" stroke="#8a6a3a" stroke-width="1.1" stroke-linecap="round"/><circle cx="16.5" cy="16" r="1.6" fill="#a8281d" stroke="${O}" stroke-width=".7"/>`),
  // crossed gladii
  swords: svg(['rotate(45 12 12)', 'rotate(-45 12 12)'].map((t) => `<g transform="${t}"><path d="M11 2.5l1-1.5 1 1.5v11.5h-2z" fill="#e6e6ea" stroke="${O}" stroke-width=".9" stroke-linejoin="round"/><rect x="8.5" y="14" width="7" height="1.8" rx=".5" fill="#c9a227" stroke="${O}" stroke-width=".7"/><rect x="11.1" y="15.8" width="1.8" height="4.2" fill="#6a4423" stroke="${O}" stroke-width=".6"/><circle cx="12" cy="20.8" r="1.1" fill="#c9a227" stroke="${O}" stroke-width=".6"/></g>`).join('')),
  // a framed picture: the share image
  picture: svg(`<rect x="3" y="4.5" width="18" height="15" rx="1.2" fill="#c9962e" stroke="${O}" stroke-width="1.3"/><rect x="5.5" y="7" width="13" height="10" fill="#bfe0ef" stroke="${O}" stroke-width=".8"/><circle cx="15.5" cy="9.6" r="1.4" fill="#f2c230"/><path d="M5.5 17l4-5 3 3.5 2-2 4 3.5z" fill="#7fa04a" stroke="${O}" stroke-width=".7" stroke-linejoin="round"/>`),
  // sound: a bronze horn with its waves; muted: the same with a cross
  sound: svg(`<path d="M4 9.5h3l5-4v13l-5-4H4z" fill="#c9962e" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/>`),
  mute: svg(`<path d="M4 9.5h3l5-4v13l-5-4H4z" fill="#b9ab8a" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="#a8281d" stroke-width="1.8" stroke-linecap="round"/>`),
  // music: a lyre
  lyre: svg(`<path d="M7 4c-3 2-3 7 0 10M17 4c3 2 3 7 0 10" fill="none" stroke="#c9962e" stroke-width="2.2" stroke-linecap="round"/><path d="M7 4c-3 2-3 7 0 10M17 4c3 2 3 7 0 10" fill="none" stroke="${O}" stroke-width=".7"/><rect x="6" y="14" width="12" height="5" rx="2" fill="#8a5a2a" stroke="${O}" stroke-width="1.1"/><path d="M6.5 5.5h11" stroke="${O}" stroke-width="1.3" stroke-linecap="round"/><path d="M10 5.5V14M12 5.5V14M14 5.5V14" stroke="#7a6a4a" stroke-width=".7"/>`),
  // the map's flame (streaks, burned towns)
  flame: svg(`<path d="M12 21c-6-1.5-6-8-2.5-12.5 0 3 2.5 3 2.5.5 4 2.5 6.5 10.5 0 12z" fill="#f08a1c" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 19.5c-2.5-1-2.5-4 0-6 .8 1.6 2.6 3 0 6z" fill="#ffd84a"/>`),
  // a siege: an hourglass
  hourglass: svg(`<path d="M6 3h12M6 21h12" stroke="#7a4a24" stroke-width="2.2" stroke-linecap="round"/><path d="M7.5 4c0 5 4.5 6 4.5 8s-4.5 3-4.5 8h9c0-5-4.5-6-4.5-8s4.5-3 4.5-8z" fill="#f3ead3" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/><path d="M9.5 19.5c.5-2.5 2.5-3 2.5-4.5 0 1.5 2 2 2.5 4.5z" fill="#d9a944"/>`),
  // late play: a small sundial-gold clock
  clock: svg(`<circle cx="12" cy="13" r="8" fill="#f3ead3" stroke="${O}" stroke-width="1.3"/><path d="M12 8.5V13l3 2" fill="none" stroke="${O}" stroke-width="1.5" stroke-linecap="round"/><path d="M10 3.5h4" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>`),
  // a bug report: a red beetle
  beetle: svg(`<path d="M12 6v14" stroke="${O}" stroke-width="1"/><path d="M5 9l-2-1.5M5 13H2.5M5.5 17l-2 1.5M19 9l2-1.5M19 13h2.5M18.5 17l2 1.5" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="12" cy="13.5" rx="7" ry="7.5" fill="#c43a2a" stroke="${O}" stroke-width="1.3"/><path d="M12 6.5v14" stroke="${O}" stroke-width="1.1"/><circle cx="9" cy="12" r="1.3" fill="${O}"/><circle cx="15" cy="12" r="1.3" fill="${O}"/><circle cx="9.5" cy="16.5" r="1.1" fill="${O}"/><circle cx="14.5" cy="16.5" r="1.1" fill="${O}"/><path d="M8.5 6.5a3.5 3 0 0 1 7 0z" fill="#2b2116"/>`),
  // the Senate: a temple front
  temple: svg(`<path d="M3 9l9-5 9 5z" fill="#efe6d4" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/><rect x="3.5" y="9" width="17" height="1.8" fill="#e2d6bc" stroke="${O}" stroke-width=".9"/>${[5.5, 9.5, 14.5, 18.5].map((x) => `<rect x="${x - 1}" y="10.8" width="2" height="7.2" fill="#f6efe0" stroke="${O}" stroke-width=".8"/>`).join('')}<rect x="2.5" y="18" width="19" height="2.4" fill="#e2d6bc" stroke="${O}" stroke-width="1"/>`),
  // the Augurs: an eagle (the aquila)
  eagle: svg(`<path d="M12 7c-2-3-6-4-10-3 2 1 3 3 3 5 2-1 4-1 5 1-1 1-1 3 0 4l2 4 2-4c1-1 1-3 0-4 1-2 3-2 5-1 0-2 1-4 3-5-4-1-8 0-10 3z" fill="#d9a944" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="12" cy="7.5" r="1.8" fill="#d9a944" stroke="${O}" stroke-width="1"/><path d="M13.5 7.3l1.2.5-1.2.4" fill="#a8281d"/>`),
  // a warning: a red triangle
  warn: svg(`<path d="M12 3l9.5 17h-19z" fill="#c43a2a" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 9v5" stroke="#fff8e6" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="#fff8e6"/>`),
  // locked: a bronze padlock
  lock: svg(`<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="${O}" stroke-width="1.8"/><rect x="5.5" y="11" width="13" height="9.5" rx="1.6" fill="#c9962e" stroke="${O}" stroke-width="1.3"/><circle cx="12" cy="15" r="1.4" fill="${O}"/><path d="M12 15.5v2.5" stroke="${O}" stroke-width="1.2"/>`),
  // moderator statistics: bars
  chart: svg(`<path d="M4 20h16" stroke="${O}" stroke-width="1.3"/><rect x="5.5" y="12" width="3" height="8" fill="#2a78d6" stroke="${O}" stroke-width=".9"/><rect x="10.5" y="7" width="3" height="13" fill="#d9a944" stroke="${O}" stroke-width=".9"/><rect x="15.5" y="10" width="3" height="10" fill="#a8281d" stroke="${O}" stroke-width=".9"/>`),
};

/** Emoji (without the variation selector) → icon key. */
export const EMOJI_ICON: Record<string, string> = {
  '📜': 'scroll', '⚔': 'swords', '🖼': 'picture', '🔊': 'sound', '🔇': 'mute', '🎵': 'lyre', '🔥': 'flame', '⏳': 'hourglass',
  '⏱': 'clock', '🐞': 'beetle', '🏛': 'temple', '🦅': 'eagle', '⚠': 'warn', '🔒': 'lock', '📊': 'chart',
};
/** Matches one of those emoji, with or without its variation selector. */
export const ICON_RE = new RegExp(`(${Object.keys(EMOJI_ICON).join('|')})️?`, 'gu');
/** HTML string version, for markup built outside the page (and for tests). */
export const iconizeHtml = (text: string): string => text.replace(ICON_RE, (_, e: string) => ICONS[EMOJI_ICON[e]!]!);
export function iconEl(emoji: string): Element {
  const t = document.createElement('template');
  t.innerHTML = ICONS[EMOJI_ICON[emoji]!]!;
  return t.content.firstElementChild!;
}
