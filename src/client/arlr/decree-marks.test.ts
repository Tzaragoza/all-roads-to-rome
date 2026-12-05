// Decree marks: every decree, real season days, several turns, both board orientations. They must never throw
// (the crash guard in app.ts is the last resort, not the plan), always draw balanced SVG and a chip, and agree
// with the engine on what they count.
import { expect, test } from 'vitest';
import { apply, checkAction, initialState, isOver, legalActions, longestRoad, Rng } from '../../shared/engine';
import type { Action, Scenario, State } from '../../shared/engine';
import { dailyScenario } from '../../shared/daily';
import { DECREES } from '../../shared/engine/decrees';
import { buildBoard, K } from './board-art';
import { decreeMarks, decreeMoment, longestPath } from './decree-marks';

const FACTIONS = ['populares', 'optimates', 'augures'] as const;
function dayFor(kind: string): Scenario | null {
  for (let i = 0; i < 59; i++) {
    const d = new Date(Date.UTC(2026, 10, 15 + i)).toISOString().slice(0, 10);
    for (const f of FACTIONS) { const { scenario } = dailyScenario(d, f); if (scenario.decree.kind === kind) return scenario; }
  }
  return null;
}
function play(sc: Scenario, seed: string, upTo: number): State[] {
  const rng = new Rng(seed); let s = initialState(sc); const states: State[] = [s];
  while (!isOver(sc, s) && s.turn < upTo) {
    for (let k = 0; k < 6; k++) {
      const acts = legalActions(sc, s).filter((a) => a.type !== 'end' && a.type !== 'accept');
      if (!acts.length) break;
      const a = rng.pick(acts); if (!checkAction(sc, s, a)) { s = apply(sc, s, a); states.push(s); }
    }
    s = apply(sc, s, { type: 'end' } as Action); states.push(s);
  }
  return states;
}
const balanced = (svg: string) => (svg.match(/<g[\s>]/g) ?? []).length === (svg.match(/<\/g>/g) ?? []).length && !/NaN|undefined|Infinity/.test(svg);

test('decree marks: all decrees, many states, both orientations: no throw, balanced SVG, a chip', () => {
  let checked = 0;
  for (const spec of DECREES) {
    const sc = dayFor(spec.kind);
    if (!sc) continue; // a decree no day of the season draws
    for (const rot of [false, true]) {
      const b = buildBoard(sc, rot), w = (rot ? sc.height : sc.width) * K, h = (rot ? sc.width : sc.height) * K;
      for (const s of play(sc, `${spec.kind}-${rot}`, 10)) {
        const m = decreeMarks(sc, s, { town: b.town, tile: b.tile, w, h }, 1 + (checked % 3) * 0.3);
        expect(balanced(m.svg), `${spec.kind} turn ${s.turn}`).toBe(true);
        expect(m.chip.length).toBeGreaterThan(0);
        checked++;
      }
    }
  }
  expect(checked).toBeGreaterThan(1000);
});

test('decree marks: the Via line is exactly the longest road the engine scores', () => {
  const sc = dayFor('via')!;
  for (const s of play(sc, 'via-len', 10)) expect(longestPath(sc, s).length).toBe(longestRoad(sc, s));
});

test('decree marks: tags stay inside the board', () => {
  const sc = dayFor('nexus')!, b = buildBoard(sc, false), w = sc.width * K, h = sc.height * K;
  for (const s of play(sc, 'edge', 10)) {
    for (const m of decreeMarks(sc, s, { town: b.town, tile: b.tile, w, h }, 1.6).svg.matchAll(/translate\(([\d.-]+),([\d.-]+)\)/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(0); expect(Number(m[1])).toBeLessThanOrEqual(w);
      expect(Number(m[2])).toBeGreaterThanOrEqual(0); expect(Number(m[2])).toBeLessThanOrEqual(h);
    }
  }
});

test('decree moments: never throw, at most a line, and they come at the turns they promise', () => {
  let said = 0;
  for (const spec of DECREES) {
    const sc = dayFor(spec.kind);
    if (!sc) continue;
    for (const s of play(sc, `${spec.kind}-moment`, 11)) {
      const m = decreeMoment(sc, s);
      if (m) { said++; expect(m.length).toBeLessThan(140); }
    }
  }
  expect(said).toBeGreaterThan(10);
  const mos = dayFor('mos')!, s6 = play(mos, 'mos6', 6).at(-1)!;
  expect(s6.turn).toBe(6);
  expect(decreeMoment(mos, s6)).toMatch(/opens next turn/);
  const ides = dayFor('idus')!;
  for (const s of play(ides, 'ides', 10)) if (decreeMoment(ides, s)) expect([ides.decree.param, ides.decree.param - 1]).toContain(s.turn);
});
