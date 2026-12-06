// The game half of the replay viewer: the real client (mountGame), with a server that answers nothing.
// The parent page (replay.ts) drives it through window.ARLR.
import '../../src/client/arlr/game.css';
import { mountGame } from '../../src/client/arlr/app';
import type { DayView, Social } from '../../src/client/arlr/app';
import { dailyScenario } from '../../src/shared/daily';
import type { Action, Faction } from '../../src/shared/engine';

const blankDay = (par: number | null): DayView => ({
  flags: { decreeMarks: true }, par, username: null, me: null, myVote: null,
  votes: { populares: 0, optimates: 0, augures: 0 }, streak: null,
  leaderboard: { board: [], players: 0, me: null },
});
// a server that is not there: nothing is sent anywhere and no player is invented. Calls that return a day get
// the empty day; lists come back empty; the rest (sharing, bug reports, moderator tools) do nothing.
const EMPTY: Record<string, unknown> = { history: [], bugs: [], rivalPlan: { actions: null, fresh: [] } };
const DAY = new Set(['finish', 'vote', 'follow', 'reset', 'practice']);
const inert = (d: DayView): Social => new Proxy({}, {
  get: (_t, k) => (k === 'then' ? undefined : async () => (typeof k === 'string' && k in EMPTY ? EMPTY[k] : typeof k === 'string' && DAY.has(k) ? d : undefined)),
}) as unknown as Social;

let stop: (() => void) | null = null;
let date = '';

export type MountOpts = { date: string; faction: Faction; actions: Action[]; fx: boolean };

function mount(o: MountOpts) {
  try { stop?.(); } catch { /* the old board is gone anyway */ }
  date = o.date;
  // a fresh device each time (the viewer page shares this storage: keep its last report, and the sound choice)
  const keep = new Set(['arlr.sound', 'arlr.music', 'arlr.replay.last']);
  for (const k of Object.keys(localStorage)) if (k.startsWith('arlr.') && !keep.has(k)) localStorage.removeItem(k);
  localStorage.setItem('arlr.tutorial', 'done');
  localStorage.setItem('arlr.tip.shield', '1');
  localStorage.setItem(`arlr.decree.${o.date}`, '1');
  if (o.actions.length) localStorage.setItem(`arlr.run.${o.date}`, JSON.stringify(o.actions)); // the resume path replays it
  if (o.fx) document.documentElement.removeAttribute('data-nofx');
  else document.documentElement.setAttribute('data-nofx', '');
  document.body.innerHTML = '<div id="root"></div>';
  const { scenario, par } = dailyScenario(o.date, o.faction);
  const d = blankDay(par);
  stop = mountGame(document.getElementById('root')!, { scenario, par, date: o.date, social: inert(d), day: d });
}

/** Press End turn as a player would (twice when the game asks to confirm), with effects on. */
function endTurn() {
  document.documentElement.removeAttribute('data-nofx');
  const end = () => document.querySelector<HTMLButtonElement>('#end');
  end()?.click();
  setTimeout(() => { if (end()?.classList.contains('warn')) end()?.click(); }, 80);
}

/** The game's own log of this run (what the player and the viewer did), as the client keeps it. */
function log(): Action[] {
  try { return JSON.parse(localStorage.getItem(`arlr.run.${date}`) ?? '[]') as Action[]; } catch { return []; }
}

(window as unknown as { ARLR: unknown }).ARLR = { mount, endTurn, log };
window.parent.postMessage({ arlr: 'ready' }, '*');
