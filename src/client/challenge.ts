/**
 * Challenge links. Reddit hands a share link's payload (`getShareData()`) to the post's first view, the feed card:
 * whether the full-screen game opened from it gets the payload too is not something we rely on. So the card keeps it
 * on the device for this post (`arlr.challenge`), and the game takes it from either place, once.
 */
export type Challenge = { from: string; score: number; sk?: number };

const KEY = 'arlr.challenge';
const TTL = 30 * 60e3;

/** "193.BlueTiger", "212.s217.BlueTiger", or the old JSON form. */
export function parseChallenge(raw: string | undefined | null): Challenge | null {
  if (!raw) return null;
  try {
    const m = /^(\d{1,4})(?:\.s(\d{1,5}))?\.([A-Za-z0-9_-]{0,24})$/.exec(raw);
    if (m) return m[3] ? { from: m[3], score: Number(m[1]), ...(m[2] ? { sk: Number(m[2]) } : {}) } : null;
    const d = JSON.parse(raw) as { from?: unknown; score?: unknown; sk?: unknown };
    if (!(typeof d.from === 'string' && d.from && typeof d.score === 'number')) return null;
    return { from: d.from, score: d.score, ...(typeof d.sk === 'number' && Number.isInteger(d.sk) ? { sk: d.sk } : {}) };
  } catch { return null; }
}

/** The feed card: keep the payload for the game window of this post. */
export function keepChallenge(raw: string | undefined, postId: string | undefined, now = Date.now()) {
  if (!raw || !parseChallenge(raw)) return;
  try { localStorage.setItem(KEY, JSON.stringify({ raw, post: postId ?? '', at: now })); } catch { /* storage blocked */ }
}

/** The game: the link's own payload if it came through, else the card's copy for this post (fresh), used once. */
export function takeChallenge(raw: string | undefined, postId: string | undefined, now = Date.now()): Challenge | null {
  let kept: string | undefined;
  try {
    const j = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    if (j) { const k = JSON.parse(j) as { raw?: string; post?: string; at?: number }; if (k.post === (postId ?? '') && now - (k.at ?? 0) < TTL) kept = k.raw; }
  } catch { /* storage blocked */ }
  return parseChallenge(raw) ?? parseChallenge(kept);
}
