// The replay viewer (`npm run replay`): paste a bug report, then step through that player's game in the real
// client, turn by turn or action by action. The board stays live: tap anything to try another line from that
// point, then go back to their game. It runs today's code, not the build the player had (see the version note).
import { dailyScenario } from '../../src/shared/daily';
import { initialState, apply, isOver, score } from '../../src/shared/engine';
import type { Action, Faction, Scenario, State } from '../../src/shared/engine';
import type { MountOpts } from './frame';

type Game = { mount(o: MountOpts): void; endTurn(): void; log(): Action[] };
type Report = { id?: string; user?: string; text?: string; ctx?: { version?: string; day?: string; mode?: string; glory?: number; denarii?: number; turn?: number; screen?: string; skirmish?: unknown; actions?: Action[] } };

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const frame = $<HTMLIFrameElement>('frame');
const game = () => (frame.contentWindow as unknown as { ARLR?: Game }).ARLR;
const FACTIONS: Faction[] = ['populares', 'optimates', 'augures'];

let report: Report | null = null;
let date = '', faction: Faction = 'populares', sc: Scenario | null = null;
let acts: Action[] = [];
let starts: number[] = [0]; // action index where each turn begins (after the previous End turn); last = acts.length
let pos = 0; // actions applied on the board
let busy = false;

// ---- screen sizes: the reporter's own first
const SIZES: Array<[string, number, number]> = [['Phone 390×780', 390, 780], ['Phone landscape 780×390', 780, 390], ['Desktop 1280×800', 1280, 800], ['Inline post 390×350', 390, 350]];
function sizes() {
  const sel = $<HTMLSelectElement>('size'), m = /^(\d+)x(\d+)/.exec(report?.ctx?.screen ?? '');
  const list: Array<[string, number, number]> = m ? [[`Reporter's ${m[1]}×${m[2]}`, +m[1]!, +m[2]!], ...SIZES] : SIZES;
  sel.innerHTML = list.map(([n, w, h]) => `<option value="${w}x${h}">${n}</option>`).join('');
  resize();
}
function resize() {
  const [w, h] = $<HTMLSelectElement>('size').value.split('x').map(Number);
  frame.width = String(w); frame.height = String(h);
}
$('size').onchange = resize;

// ---- loading a report
function parse(raw: string): Report {
  const j = JSON.parse(raw) as unknown;
  if (Array.isArray(j)) return { ctx: { actions: j as Action[] } };
  return j as Report;
}
function replayable(d: string, f: Faction, a: Action[]): State | null {
  const { scenario } = dailyScenario(d, f);
  let s = initialState(scenario);
  try { for (const x of a) s = apply(scenario, s, x); } catch { return null; }
  return s;
}
/** Which faction wrote that day's decree is not in the report: the one whose decree makes the log legal (and matches its numbers). */
function detect(d: string, a: Action[], ctx: Report['ctx']): Faction | null {
  const ok = FACTIONS.map((f) => [f, replayable(d, f, a)] as const).filter(([, s]) => s);
  const exact = ok.find(([, s]) => ctx?.glory === undefined || (s!.glory === ctx.glory && s!.denarii === ctx.denarii));
  return (exact ?? ok[0])?.[0] ?? null;
}
function load(r: Report, d: string, f: Faction | '') {
  const a = r.ctx?.actions ?? [];
  if (!d) throw new Error('No day: the report has none, type it (YYYY-MM-DD).');
  if (r.ctx?.skirmish) throw new Error('Skirmish reports are not supported yet: this viewer replays daily maps.');
  const fac = f || detect(d, a, r.ctx);
  if (!fac) throw new Error(`These actions are not legal on ${d} under any faction's decree (a newer engine, or the wrong day).`);
  if (!replayable(d, fac, a)) throw new Error(`Not legal on ${d} under the ${fac}' decree.`);
  report = r; date = d; faction = fac; acts = a; sc = dailyScenario(d, fac).scenario;
  starts = [0]; a.forEach((x, i) => { if (x.type === 'end') starts.push(i + 1); });
  if (starts.at(-1) !== a.length) starts.push(a.length);
  $<HTMLInputElement>('scrub').max = String(a.length);
  const c = r.ctx ?? {};
  $('who').innerHTML = `<b>${esc(r.user ?? 'unknown')}</b> · ${d} · ${sc.decree.title} (${fac}) · ${a.length} actions${c.version ? ` · <span class="muted" title="This viewer runs today's code, not that build">played on ${esc(c.version)}</span>` : ''}${r.text ? ` · “${esc(r.text.length > 90 ? r.text.slice(0, 90) + '…' : r.text)}”` : ''}`;
  $('who').title = r.text ?? '';
  sizes();
  go(0, false);
}
const esc = (t: string) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

// ---- moving through the game
const turnAt = (p: number) => { let t = 0; while (t + 1 < starts.length && starts[t + 1]! <= p) t++; return t; }; // 0-based turn index
function go(p: number, animate: boolean) {
  const g = game();
  if (!g || !sc) return;
  p = Math.max(0, Math.min(acts.length, p));
  // one turn forward, animated: set the board just before that End turn, then press it
  if (animate && p > 0 && acts[p - 1]!.type === 'end' && $<HTMLInputElement>('anim').checked) {
    busy = true;
    g.mount({ date, faction, actions: acts.slice(0, p - 1), fx: false });
    setTimeout(() => { g.endTurn(); busy = false; }, 250);
  } else g.mount({ date, faction, actions: acts.slice(0, p), fx: false });
  pos = p;
  status();
}
function status() {
  if (!sc) return;
  const scn = sc;
  let s = initialState(scn);
  for (const x of acts.slice(0, pos)) s = apply(scn, s, x);
  const over = isOver(scn, s), b = over ? score(scn, s) : null, next = acts[pos];
  $<HTMLInputElement>('scrub').value = String(pos);
  $('pos').textContent = `turn ${Math.min(turnAt(pos) + 1, scn.rules.turns)}/${scn.rules.turns} · action ${pos}/${acts.length}`;
  const c = report?.ctx, last = pos === acts.length;
  const check = last && c?.glory !== undefined ? (s.glory === c.glory && s.denarii === c.denarii
    ? ' · <span class="ok">matches the report</span>'
    : ` · <span class="bad">report said ${c.glory}★ ${c.denarii} denarii</span>`) : '';
  $('state').innerHTML = `glory <b>${s.glory}</b> · denarii <b>${s.denarii}</b> · legions at ${s.legions.map((t) => scn.towns[t]!.name).join(', ') || 'none'}`
    + (b ? ` · final <b>${b.total}</b> (decree ${b.decree >= 0 ? '+' : ''}${b.decree}${b.penalty ? `, −${b.penalty} lost legions` : ''})` : '')
    + check + (next ? ` · <span class="muted">next: ${describe(scn, next)}</span>` : '');
  for (const [id, off] of [['first', pos === 0], ['prevT', pos === 0], ['prevA', pos === 0], ['nextA', last], ['nextT', last], ['last', last]] as const)
    $<HTMLButtonElement>(id).disabled = off;
}
function describe(scn: Scenario, a: Action): string {
  const town = (t: number) => scn.towns[t]?.name ?? `#${t}`;
  switch (a.type) {
    case 'road': { const r = scn.roads[a.road]!; return `road ${a.road} (${town(r.a)}–${town(r.b)})`; }
    case 'camp': return `legion ${a.legion} → ${town(a.town)}`;
    case 'garrison': return `garrison at ${town(a.town)}`;
    case 'end': return 'End turn';
    default: return JSON.stringify(a);
  }
}

const prevTurn = () => { const t = turnAt(pos); go(starts[pos > starts[t]! ? t : Math.max(0, t - 1)]!, false); };
const nextTurn = () => go(starts[Math.min(starts.length - 1, turnAt(pos) + 1)]!, true);
$('first').onclick = () => go(0, false);
$('last').onclick = () => go(acts.length, false);
$('prevT').onclick = prevTurn;
$('nextT').onclick = nextTurn;
$('prevA').onclick = () => go(pos - 1, false);
$('nextA').onclick = () => go(pos + 1, true);
$<HTMLInputElement>('scrub').oninput = (e) => go(Number((e.target as HTMLInputElement).value), false);
$('unbranch').onclick = () => go(pos, false);

function keys(e: KeyboardEvent) {
  if (!sc || (e.target as Element)?.closest?.('textarea, input, select, dialog')) return;
  const k = e.key;
  if (k === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) go(pos - 1, false); else prevTurn(); }
  else if (k === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) go(pos + 1, true); else nextTurn(); }
  else if (k === 'Home') go(0, false);
  else if (k === 'End') go(acts.length, false);
}
addEventListener('keydown', keys);

// ---- your own moves on the board: a branch from the player's game
setInterval(() => {
  const g = game();
  if (!g || !sc || busy) return;
  const mine = g.log(), theirs = acts.slice(0, pos);
  let common = 0;
  while (common < mine.length && common < theirs.length && JSON.stringify(mine[common]) === JSON.stringify(theirs[common])) common++;
  // pressing Next turn with animation adds their own End turn: that is still their game
  const same = common === theirs.length && mine.length === theirs.length;
  $('branch').hidden = same;
  if (!same) $('branchN').textContent = `${mine.length - common} action${mine.length - common === 1 ? '' : 's'}${common < theirs.length ? `, from action ${common}` : ''}`;
}, 500);

// ---- the paste dialog
const dlg = $<HTMLDialogElement>('dlg');
$('load').onclick = () => { $('err').textContent = ''; dlg.showModal(); $<HTMLTextAreaElement>('paste').focus(); };
$<HTMLTextAreaElement>('paste').oninput = () => {
  try { const r = parse($<HTMLTextAreaElement>('paste').value); if (r.ctx?.day) $<HTMLInputElement>('day').value = r.ctx.day; $('err').textContent = ''; } catch { /* still typing */ }
};
$('ok').onclick = (e) => {
  try {
    const r = parse($<HTMLTextAreaElement>('paste').value);
    load(r, $<HTMLInputElement>('day').value.trim() || r.ctx?.day || '', $<HTMLSelectElement>('fac').value as Faction | '');
    try { localStorage.setItem('arlr.replay.last', $<HTMLTextAreaElement>('paste').value); } catch { /* fine */ }
  } catch (err) { e.preventDefault(); $('err').textContent = (err as Error).message; }
};

// once the game page is up: arrows work from inside it too, and the last report comes back
addEventListener('message', (e) => {
  if ((e.data as { arlr?: string })?.arlr !== 'ready') return;
  frame.contentWindow?.addEventListener('keydown', keys);
  if (sc) { go(pos, false); return; }
  const last = localStorage.getItem('arlr.replay.last');
  if (last) { $<HTMLTextAreaElement>('paste').value = last; try { const r = parse(last); load(r, r.ctx?.day ?? '', ''); } catch { /* show the dialog instead */ } }
  if (!sc) $('load').click();
});
sizes();
