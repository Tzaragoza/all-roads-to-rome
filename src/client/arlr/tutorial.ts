// The guided first campaign: a small handcrafted map on the real engine, with a revolt placed so
// every lesson happens on cue. Each step says one thing, highlights one target, allows one kind of
// action, and advances when the player has done it (or taps Next on purely informative steps).
import { DEFAULT_RULES } from '../../shared/engine';
import type { Action, Road, Scenario, State, Terrain, Town } from '../../shared/engine';

const COST: Record<Terrain, number> = { plain: 1, forest: 2, hills: 3 };

function build(): Scenario {
  const T: Array<[string, number, number, number, number, Terrain]> = [
    // name, x, y, value, tribe, terrain
    ['Castra', 50, 92, 0, -1, 'plain'],
    ['Aquae', 32, 72, 1, 0, 'plain'],
    ['Vesontio', 68, 70, 2, 0, 'forest'],
    ['Lutetia', 30, 46, 3, 1, 'plain'],
    ['Bibracte', 60, 42, 3, 1, 'plain'],
    ['Alesia', 46, 16, 4, 1, 'plain'],
    ['Gergovia', 82, 40, 2, 0, 'forest'],
  ];
  const hop = [0, 1, 1, 2, 2, 3, 2];
  const towns: Town[] = T.map(([name, x, y, value, tribe, terrain], id) => ({ id, name, x, y, value, tribe, hop: hop[id]!, terrain }));
  const pairs: Array<[number, number]> = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [3, 5], [2, 6], [4, 6]];
  const roads: Road[] = pairs.map(([a, b], id) => {
    const terrain = COST[towns[a]!.terrain] >= COST[towns[b]!.terrain] ? towns[a]!.terrain : towns[b]!.terrain;
    return { id, a, b, terrain, cost: COST[terrain] + Math.floor(0.7 * Math.max(hop[a]!, hop[b]!)) };
  });
  return {
    version: 2, seed: 'tutorial', width: 100, height: 100, castra: 0,
    rules: { ...DEFAULT_RULES, turns: 6 },
    towns, roads,
    tribes: [{ id: 0, name: 'Aedui' }, { id: 1, name: 'Remi' }],
    events: [{ turn: 3, kind: 'revolt', tribe: 1, effect: { type: 'cut', mode: 'all' } }],
    // a simple decree that changes nothing on the board: the lesson is only "there is one, tap it to read it"
    decree: { kind: 'via', faction: 'populares', title: 'Via Militaris', text: 'At the end of the game, +2 glory for every road in your longest line of roads from the castra.', param: 0, bonus: 2 },
  };
}
export const TUTORIAL: Scenario = build();
export const roadBetween = (a: number, b: number) => TUTORIAL.roads.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))!.id;

/** What the step engine can see of the game. */
/** `read`: the player opened the decree during the tutorial. */
export type TutView = { s: State; moving: number | null; sel: number | null; read?: boolean };
export type TutTarget = { road?: number; town?: number; legion?: number; el?: string };
export type TutStep = {
  id: string;
  text: string;
  target?: TutTarget | ((g: TutView) => TutTarget);
  /** Informative step: shows a Next button (label optional). */
  next?: string;
  /** Advances when this becomes true. */
  done?: (g: TutView) => boolean;
  /** Which game actions are allowed on this step (default: none). */
  allow?: (a: Action) => boolean;
};

const R = roadBetween;
const built = (g: TutView, a: number, b: number) => g.s.built[R(a, b)]!;

export const STEPS: TutStep[] = [
  { id: 'welcome', next: 'Show me',
    text: 'Welcome, general! Build roads out from your camp, the <b>castra</b> {where}, to win Gaul\'s towns. Every Roman town pays <b>glory</b> each turn: the most glory wins.' },
  { id: 'road1', target: { road: R(0, 1) }, allow: (a) => a.type === 'road' && a.road === R(0, 1), done: (g) => built(g, 0, 1),
    text: 'Tap the dashed road to <b>Aquae</b>. Its milestone shows the price: 1 <b>denarius</b> 🪙.' },
  { id: 'road2', target: { road: R(1, 3) }, allow: (a) => a.type === 'road' && a.road === R(1, 3), done: (g) => built(g, 1, 3),
    text: 'Aquae is Roman. Build on to <b>Lutetia</b> ★★★: towns farther out are worth more.' },
  { id: 'end1', target: { el: '#end' }, allow: (a) => a.type === 'end', done: (g) => g.s.turn >= 2,
    text: 'End the turn to get paid.' },
  { id: 'income', next: 'Next',
    text: '<b>+4 glory</b> (Aquae 1 + Lutetia 3) and <b>+3 🪙</b>: 2 from the castra, 1 from Lutetia. Towns of ★★★ and up pay coin too.' },
  { id: 'decree', target: { el: '#decree' }, done: (g) => !!g.read,
    text: 'Each day the Senate passes a <b>📜 Decree</b>: one rule that changes the day. Tap it to read today\'s.' },
  { id: 'forecast', target: { el: '.forecast' }, next: 'Next',
    text: '<b>Trouble:</b> the <b>Remi</b> revolt at the end of next turn and cut every unprotected road in their lands. The map just switched to the <b>Military</b> view: it does that by itself when trouble is coming.' },
  { id: 'standard', target: { legion: 0 }, done: (g) => g.moving === 0,
    text: 'Protect your roads: tap your legion\'s <b>standard</b> (banner I) at the castra.' },
  { id: 'march', target: { town: 3 }, allow: (a) => a.type === 'camp' && a.town === 3, done: (g) => g.s.legions[0] === 3,
    text: 'Tap <b>Lutetia</b>. A legion marches up to 2 roads a turn and shields every road touching its town.' },
  { id: 'road3', target: (g) => ({ road: built(g, 3, 4) ? R(4, 5) : R(3, 4) }),
    allow: (a) => a.type === 'road' && (a.road === R(3, 4) || a.road === R(4, 5)), done: (g) => built(g, 3, 4) && built(g, 4, 5),
    text: 'Push on: <b>Lutetia → Bibracte</b>, then <b>Bibracte → Alesia</b> ★★★★.' },
  { id: 'lens', next: 'Next',
    text: '<b>Gold</b> roads are shielded. Bibracte → Alesia touches no legion: it glows <b>red</b>, so it will be cut.' },
  { id: 'end2', target: { el: '#end' }, allow: (a) => a.type === 'end', done: (g) => g.s.turn >= 3,
    text: 'End the turn: Bibracte and Alesia pay their stars now.' },
  { id: 'end3', target: { el: '#end' }, allow: (a) => a.type === 'end', done: (g) => g.s.turn >= 4,
    text: 'The revolt strikes at the end of <b>this</b> turn. End it and watch.' },
  { id: 'aftermath', next: 'Next',
    text: 'The red road is rubble and Alesia is lost. The gold roads held.' },
  { id: 'reroute', target: { road: R(3, 5) }, allow: (a) => a.type === 'road' && a.road === R(3, 5), done: (g) => built(g, 3, 5),
    text: 'Win Alesia back another way: <b>Lutetia → Alesia</b> touches your legion, so it is shielded.' },
  { id: 'garrisonTown', target: { town: 4 }, done: (g) => g.sel === 4 || g.s.garrison[4]!,
    text: 'Legions move on; <b>garrisons</b> stay. Tap <b>Bibracte</b>.' },
  { id: 'garrison', target: (g) => (g.sel === 4 ? { el: '[data-garrison]' } : { town: 4 }),
    allow: (a) => a.type === 'garrison' && a.town === 4, done: (g) => g.s.garrison[4]!,
    text: 'Build a <b>garrison</b>: it shields Bibracte and every road around it, for good.' },
  { id: 'vote', next: 'Begin your campaign',
    text: 'That\'s the game. Every day brings a new map and a new decree: beat <b>Caesar\'s score</b>{par}. Afterwards, you vote for tomorrow\'s decree.' },
];
