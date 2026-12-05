// Decree marks: what today's decree is counting, drawn on the map (green roads, a distance line, short tags)
// and summed up in the decree chip. Pure: everything comes from the scenario, the state and the board, so the
// marks follow every action on the next redraw. Behind a lever: `flags.decreeMarks` (moderators switch it off
// for everyone from the results page) and a crash guard in app.ts (any error here turns the marks off for the
// session and the map draws without them). Reviewed on real maps: see the "Decree visuals" page (29 Nov 2026).
import {
  checkAction, decreeStatus, forecastPreview, garrisonCost, hubs, protectedTowns, recruitCost, shores, supplied,
} from '../../shared/engine';
import type { Action, Pt, Scenario, State } from '../../shared/engine';

export type MarksBoard = { town: Pt[]; tile: Pt[][]; w: number; h: number };
export type DecreeMarks = { svg: string; chip: string };

const G = '#2e8b3e', GD = '#1f5f2a', R = '#b3261e', RD = '#7c1a14', N = '#7a6a4a', ND = '#4a3f2a', PAPER = '#fbf6ea';
const n1 = (v: number) => v.toFixed(1);
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
type Tone = 'g' | 'r' | 'n';

/** Static per map (towns' distances and tribes never change): the distance lines and tribe outlines, cached. */
const lineCache = new Map<string, string>();

export function decreeMarks(sc: Scenario, s: State, B: MarksBoard, u: number): DecreeMarks {
  const k = u / 1.6; // marks were sized at the board's usual scale; follow the map's UI scale like its own labels
  const P = B.town;
  const tag = (x: number, y: number, txt: string, tone: Tone = 'g') => {
    const w = (Math.max(30, txt.length * 9.4 + 14)) * k, h = 24 * k;
    x = Math.min(B.w - w / 2 - 6, Math.max(w / 2 + 6, x)); y = Math.min(B.h - h / 2 - 4, Math.max(h / 2 + 4, y));
    const [col, ink] = tone === 'g' ? [G, GD] : tone === 'r' ? [R, RD] : [N, ND];
    return `<g class="dmk" transform="translate(${n1(x)},${n1(y)})"><rect x="${n1(-w / 2)}" y="${n1(-h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(h / 2)}" fill="${PAPER}" stroke="${col}" stroke-width="${n1(2.5 * k)}"/><text y="${n1(6 * k)}" text-anchor="middle" font-size="${n1(15.5 * k)}" font-weight="bold" fill="${ink}" font-family="system-ui,sans-serif">${esc(txt)}</text></g>`;
  };
  const under = (t: number, txt: string, tone: Tone = 'g') => tag(P[t]!.x, P[t]!.y + 58 * k, txt, tone);
  const mid = (r: number) => { const x = sc.roads[r]!, a = P[x.a]!, b = P[x.b]!; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const greenRoad = (r: number) => {
    const x = sc.roads[r]!, a = P[x.a]!, b = P[x.b]!, d = `M${n1(a.x)},${n1(a.y)} L${n1(b.x)},${n1(b.y)}`;
    return `<path d="${d}" stroke="${G}" stroke-width="${n1(9 * k)}" stroke-linecap="round" opacity=".92" fill="none"/><path d="${d}" stroke="#e9f6e2" stroke-width="${n1(3 * k)}" stroke-dasharray="${n1(1 * k)} ${n1(11 * k)}" stroke-linecap="round" fill="none"/>`;
  };
  const ring = (t: number, col = G) => `<circle cx="${n1(P[t]!.x)}" cy="${n1(P[t]!.y)}" r="${n1(40 * k)}" fill="none" stroke="${col}" stroke-width="${n1(4 * k)}"/>`;
  const costRing = (r: number, tone: 'g' | 'r') => { const m = mid(r); return `<circle cx="${n1(m.x)}" cy="${n1(m.y)}" r="${n1(19 * k)}" fill="none" stroke="${tone === 'g' ? G : R}" stroke-width="${n1(5 * k)}"/><circle cx="${n1(m.x)}" cy="${n1(m.y)}" r="${n1(19 * k)}" fill="none" stroke="#fff" stroke-width="${n1(1.4 * k)}" stroke-dasharray="${n1(2 * k)} ${n1(5 * k)}"/>`; };
  const pip = (t: number, glyph: string, filled: boolean) => {
    const cx = P[t]!.x - 34 * k, cy = P[t]!.y - 26 * k, r = 13 * k;
    const inner = glyph === 'shield'
      ? `<path d="M${n1(cx - 6 * k)},${n1(cy - 7 * k)} L${n1(cx + 6 * k)},${n1(cy - 7 * k)} L${n1(cx + 6 * k)},${n1(cy)} Q${n1(cx + 6 * k)},${n1(cy + 6 * k)} ${n1(cx)},${n1(cy + 9 * k)} Q${n1(cx - 6 * k)},${n1(cy + 6 * k)} ${n1(cx - 6 * k)},${n1(cy)} Z" fill="${filled ? '#fff' : 'none'}" stroke="${filled ? '#fff' : G}" stroke-width="${n1(2 * k)}"/>`
      : `<text x="${n1(cx)}" y="${n1(cy + 5.5 * k)}" text-anchor="middle" font-size="${n1(15 * k)}" font-weight="bold" fill="${filled ? '#fff' : G}" font-family="system-ui,sans-serif">${esc(glyph)}</text>`;
    return `<g class="dmk"><circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}" fill="${filled ? G : PAPER}" stroke="${G}" stroke-width="${n1(2.5 * k)}"/>${inner}</g>`;
  };

  // ---- the F.2 distance line and tribe outlines: tile edges facing a town tile on the other side
  const inPoly = (x: number, y: number, poly: Pt[]) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i]!, b = poly[j]!;
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  };
  const boundary = (inside: (t: number) => boolean): string => {
    const tiles = B.tile.slice(0, sc.towns.length);
    const sideOf = (x: number, y: number) => { for (let t = 0; t < tiles.length; t++) if (tiles[t] && inPoly(x, y, tiles[t]!)) return inside(t); return null; };
    const out: string[] = [];
    tiles.forEach((poly, t) => {
      if (!poly || !inside(t)) return;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i]!, b = poly[(i + 1) % poly.length]!, len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 4) continue;
        const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        let hit = false;
        for (const off of [10, 16, 24]) for (const sg of [1, -1]) {
          const sx = mx + sg * nx * off, sy = my + sg * ny * off;
          if (!inPoly(sx, sy, poly) && sideOf(sx, sy) === false) hit = true;
        }
        if (hit) out.push(`M${n1(a.x)},${n1(a.y)} L${n1(b.x)},${n1(b.y)}`);
      }
    });
    return out.join(' ');
  };
  const cached = (key: string, f: () => string) => { const kk = `${sc.seed}|${B.w}x${B.h}|${key}`; let v = lineCache.get(kk); if (v === undefined) { v = f(); lineCache.set(kk, v); } return v; };
  const contour = (n: number, label: string) => {
    const d = cached(`hop${n}`, () => boundary((t) => sc.towns[t]!.hop >= n));
    if (!d) return '';
    const segs = [...d.matchAll(/M([\d.-]+),([\d.-]+) L([\d.-]+),([\d.-]+)/g)].map((m) => ({ x: (Number(m[1]) + Number(m[3])) / 2, y: (Number(m[2]) + Number(m[4])) / 2 }));
    const c = segs.sort((p1, p2) => Math.abs(p1.x - B.w / 2) - Math.abs(p2.x - B.w / 2))[0];
    return `<path d="${d}" stroke="#123d1b" stroke-width="${n1(11 * k)}" stroke-linecap="round" fill="none" opacity=".55"/><path d="${d}" stroke="${G}" stroke-width="${n1(7 * k)}" stroke-linecap="round" stroke-dasharray="${n1(18 * k)} ${n1(10 * k)}" fill="none"/>${c ? tag(c.x, c.y, label) : ''}`;
  };
  const tribeOutline = (tribe: number) => {
    const d = cached(`tribe${tribe}`, () => boundary((t) => sc.towns[t]!.tribe === tribe));
    return d ? `<path d="${d}" stroke="${G}" stroke-width="${n1(8 * k)}" fill="none" opacity=".85"/><path d="${d}" stroke="#e9f6e2" stroke-width="${n1(2.5 * k)}" stroke-dasharray="${n1(2 * k)} ${n1(10 * k)}" fill="none"/>` : '';
  };

  // ---- state
  const d = sc.decree, p = d.param, sup = supplied(sc, s), sh = shores(sc), ds = decreeStatus(sc, s);
  const held = sc.towns.filter((t) => t.id !== sc.castra && sup[t.id]).map((t) => t.id);
  const deg = new Array<number>(sc.towns.length).fill(0);
  for (const r of sc.roads) if (s.built[r.id]) { deg[r.a]!++; deg[r.b]!++; }
  const buildable = (r: number) => { const x = sc.roads[r]!; return !s.built[r] && !s.rubble[r] && (sup[x.a] || sup[x.b]); };
  const rough = (t: number) => sc.towns[t]!.terrain !== 'plain';
  const legs = s.legions, mk: string[] = [];
  const pl = (n: number, w: string, ws = `${w}s`) => `${n} ${n === 1 ? w : ws}`;
  const cutsSoFar = s.history.reduce((n, h) => n + h.cut.length, 0);

  switch (d.kind) {
    case 'triumph': {
      mk.push(contour(p, `${p} roads out: triumph line`));
      let n = 0; for (const t of legs) if (t !== sc.castra && sc.towns[t]!.hop >= p) { n++; mk.push(ring(t), under(t, '+6★ at the end')); }
      return { svg: mk.join(''), chip: `${pl(n, 'legion')} beyond the line · +${6 * n}★ at the end` };
    }
    case 'via': {
      const path = longestPath(sc, s); for (const r of path) mk.push(greenRoad(r));
      let end = sc.castra; for (const r of path) { const x = sc.roads[r]!; end = x.a === end ? x.b : x.a; }
      if (path.length) mk.push(under(end, `${path.length} roads · +${2 * path.length}★`));
      for (const r of sc.roads) if ((r.a === end || r.b === end) && buildable(r.id) && !checkAction(sc, s, { type: 'road', road: r.id } as Action)) { const m = mid(r.id); mk.push(tag(m.x, m.y - 30 * k, '+1 Via')); }
      return { svg: mk.join(''), chip: `Longest road ${path.length} · +${2 * path.length}★ at the end` };
    }
    case 'marius': {
      for (const t of new Set(legs)) mk.push(under(t, `+${4 * legs.filter((x) => x === t).length}★ if kept`));
      return { svg: mk.join(''), chip: `${pl(legs.length, 'legion')} · +${4 * legs.length}★ at the end · next recruit ${recruitCost(sc, s)}🪙` };
    }
    case 'panem':
      mk.push(tag(P[sc.castra]!.x, P[sc.castra]!.y + 58 * k, 'castra +4🪙 a turn'));
      return { svg: mk.join(''), chip: 'Towns pay no 🪙 today · the castra pays 4🪙' };
    case 'cursus': {
      const cheap = s.turn <= p;
      for (const r of sc.roads) if (buildable(r.id)) mk.push(costRing(r.id, cheap ? 'g' : 'r'));
      return { svg: mk.join(''), chip: cheap ? (s.turn === p ? 'Cheap roads end this turn' : `Roads −1🪙 through turn ${p}`) : 'Roads now cost +1🪙' };
    }
    case 'mare': case 'classis': {
      // the game already marks ports with an anchor: only the decree's payoff is added
      let n = 0; for (const t of held) if (sh.coast[t]) { n++; mk.push(under(t, d.kind === 'mare' ? '+3★/turn' : '+2★ · shields')); }
      if (d.kind === 'classis') for (const r of sc.roads) if (s.built[r.id] && ((sh.coast[r.a] && sup[r.a]) || (sh.coast[r.b] && sup[r.b]))) mk.unshift(greenRoad(r.id));
      return { svg: mk.join(''), chip: d.kind === 'mare' ? `${pl(n, 'port')} supplied · ${ds.progress}` : `${pl(n, 'port')} supplied · +${2 * n}★ at the end` };
    }
    case 'montes': case 'castella': {
      for (const t of sc.towns) if (t.id !== sc.castra && rough(t.id)) {
        mk.push(pip(t.id, '▲', d.kind === 'montes' ? !!sup[t.id] : !!s.garrison[t.id]));
        if (d.kind === 'montes' && sup[t.id]) mk.push(under(t.id, '+2★/turn'));
        if (d.kind === 'castella' && sup[t.id]) mk.push(under(t.id, s.garrison[t.id] ? '+4★ at the end' : `garrison ${garrisonCost(sc, s, t.id)}🪙`, s.garrison[t.id] ? 'g' : 'n'));
      }
      if (d.kind === 'montes') for (const r of sc.roads) if (buildable(r.id) && r.terrain !== 'plain') mk.push(costRing(r.id, 'g'));
      return { svg: mk.join(''), chip: ds.progress };
    }
    case 'legatio': {
      const tribes = [...new Set(sc.towns.filter((t) => t.id !== sc.castra).map((t) => t.tribe))];
      const cnt = tribes.map((tr) => ({ tr, n: held.filter((t) => sc.towns[t]!.tribe === tr).length }));
      const min = Math.min(...cnt.map((c) => c.n)), weak = cnt.filter((c) => c.n === min);
      for (const w of weak) {
        mk.push(tribeOutline(w.tr));
        const ts = sc.towns.filter((t) => t.tribe === w.tr), cx = ts.reduce((a, t) => a + P[t.id]!.x, 0) / ts.length, cy = ts.reduce((a, t) => a + P[t.id]!.y, 0) / ts.length;
        mk.push(tag(cx, cy, `Weakest: ${sc.tribes[w.tr]?.name ?? 'tribe'} · ${pl(w.n, 'town')} · +3★ each/turn`));
      }
      return { svg: mk.join(''), chip: `Weakest tribe${weak.length > 1 ? 's (tied)' : ''}: ${weak.map((w) => sc.tribes[w.tr]?.name ?? '').join(', ')} · ${ds.progress}` };
    }
    case 'devotio': {
      mk.push(contour(p, `${p} roads out: campaign line`));
      for (const t of legs) if (sc.towns[t]!.hop >= p) mk.push(ring(t), under(t, '+4★/turn'));
      return { svg: mk.join(''), chip: `Legions shield nothing today · ${ds.progress}` };
    }
    case 'census': {
      mk.push(contour(4, 'census line: roads beyond +2🪙'));
      for (const r of sc.roads) if (buildable(r.id) && Math.max(sc.towns[r.a]!.hop, sc.towns[r.b]!.hop) >= 4) mk.push(costRing(r.id, 'r'));
      return { svg: mk.join(''), chip: `${pl(held.length, 'town')} counted · +${3 * held.length}★ at the end` };
    }
    case 'pax': {
      const f = forecastPreview(sc, s);
      if (!cutsSoFar) for (const r of f?.cut ?? []) { const m = mid(r); mk.push(tag(m.x, m.y - 26 * k, 'breaks Pax', 'r')); }
      return { svg: mk.join(''), chip: cutsSoFar ? 'Pax broken: a road was cut' : `Unbroken · ${held.length} of ${p} towns${f?.cut.length ? ` · ${f.cut.length} at risk on turn ${f.turn}` : ''}` };
    }
    case 'nexus': {
      for (const t of held) if (deg[t]! >= p - 1) { if (deg[t]! >= p) mk.push(ring(t)); mk.push(under(t, deg[t]! >= p ? 'hub +3★' : `${deg[t]}/${p}: one road short`, deg[t]! >= p ? 'g' : 'n')); }
      return { svg: mk.join(''), chip: `${ds.progress} · +${3 * hubs(sc, s, p).length}★ at the end` };
    }
    case 'peace': {
      for (const t of sc.towns) if (s.garrison[t.id]) mk.push(under(t.id, '+3★ at the end'));
      return { svg: mk.join(''), chip: `${pl(s.garrisons, 'garrison')} · +${3 * s.garrisons}★ · next one ${garrisonCost(sc, s)}🪙` };
    }
    case 'treasury':
      return { svg: '', chip: `${s.denarii}🪙 in the treasury = ${s.denarii >= 0 ? '+' : ''}${2 * s.denarii}★ at the end` };
    case 'censor': {
      const pr = protectedTowns(sc, s); let n = 0;
      for (const t of held) { if (pr[t]) n++; mk.push(pip(t, 'shield', !!pr[t])); }
      return { svg: mk.join(''), chip: `${n} of ${held.length} supplied towns shielded · +${4 * n}★ at the end` };
    }
    case 'limes': {
      // the game already marks frontier towns: only the decree's cost and payoff are added
      for (const t of held) if (sh.frontier[t]) mk.push(under(t, s.garrison[t] ? '+5★ at the end' : `garrison ${garrisonCost(sc, s, t)}🪙`, s.garrison[t] ? 'g' : 'n'));
      return { svg: mk.join(''), chip: ds.progress };
    }
    case 'mos': {
      if (s.turn < 7) {
        mk.push(contour(4, 'pomerium: no road past here before turn 7'));
        for (const r of sc.roads) if (buildable(r.id) && Math.max(sc.towns[r.a]!.hop, sc.towns[r.b]!.hop) >= 4) { const m = mid(r.id); mk.push(tag(m.x, m.y - 26 * k, '🔒 turn 7', 'n')); }
      }
      return { svg: mk.join(''), chip: s.turn < 7 ? `The pomerium opens on turn 7 · ${ds.progress}` : ds.progress };
    }
    case 'cincinnatus': {
      const left = sc.rules.turns - s.turn + 1, dist = roadDist(sc, s), home = legs.filter((t) => t === sc.castra).length;
      mk.push(tag(P[sc.castra]!.x, P[sc.castra]!.y + 58 * k, `home: ${home} · +${7 * home}★`));
      for (const t of legs) if (t !== sc.castra) { const turns = Math.ceil(dist[t]! / 2); mk.push(under(t, turns <= left ? `home in ${pl(turns, 'turn')}` : 'too far to get home', turns <= left ? 'g' : 'r')); }
      return { svg: mk.join(''), chip: `${s.turn >= sc.rules.turns - 1 ? 'Last turns to head home · ' : ''}${home} at the castra · +${7 * home}★ at the end` };
    }
    case 'saturnalia':
      for (const r of sc.roads) if (buildable(r.id)) mk.push(costRing(r.id, r.terrain === 'plain' ? 'r' : 'g'));
      return { svg: mk.join(''), chip: 'Terrain reversed: plains +1🪙, forest −1🪙, hills −2🪙' };
    case 'lupercalia': {
      const f = forecastPreview(sc, s);
      for (const r of f?.cut ?? []) { const m = mid(r); mk.push(tag(m.x, m.y - 26 * k, '🐺 +4★')); }
      return { svg: mk.join(''), chip: `${ds.progress} · +${4 * cutsSoFar}★${f?.cut.length ? ` · ${f.cut.length} more on turn ${f.turn}` : ''}` };
    }
    case 'libri':
      for (const t of sc.towns) if (s.garrison[t.id]) mk.push(under(t.id, 'no shield today', 'n'));
      for (const t of new Set(legs)) mk.push(under(t, 'shields roads'));
      return { svg: mk.join(''), chip: 'Every event foretold · only legions shield roads' };
    case 'idus': {
      if (s.turn <= p) {
        const max = Math.max(0, ...held.map((t) => deg[t]!)), targets = held.filter((t) => deg[t] === max && max > 0);
        for (const t of targets) mk.push(ring(t, R), under(t, `🗡 Ides · turn ${p}`, 'r'));
      }
      return { svg: mk.join(''), chip: s.turn <= p ? `Ides at the end of turn ${p} · ${ds.progress}` : ds.progress };
    }
  }
  return { svg: '', chip: ds.progress };
}

/**
 * Decree moments (F.5): the turn starts where today's decree is about to bite, so the game says it once and the
 * marks pulse. `s` is the state at the start of the new turn. Null on ordinary turns. Pure, so it is tested
 * and decided the same way on every device.
 */
export function decreeMoment(sc: Scenario, s: State): string | null {
  const d = sc.decree, p = d.param, T = sc.rules.turns, t = s.turn, last = t === T;
  if (t > T) return null;
  const f = forecastPreview(sc, s), soon = f && f.turn <= t + 1 ? f : null;
  const cuts = s.history.reduce((n, h) => n + h.cut.length, 0);
  const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  switch (d.kind) {
    case 'idus': {
      if (t !== p && t !== p - 1) return null;
      const deg = new Array<number>(sc.towns.length).fill(0);
      for (const r of sc.roads) if (s.built[r.id]) { deg[r.a]!++; deg[r.b]!++; }
      const sup = supplied(sc, s), held = sc.towns.filter((x) => x.id !== sc.castra && sup[x.id]);
      const max = Math.max(0, ...held.map((x) => deg[x.id]!)), target = held.find((x) => deg[x.id] === max && max > 0);
      if (!target) return null;
      return t === p ? `🗡 The Ides fall at the end of this turn: every road of ${target.name} (${max}) will be cut, guarded or not.`
        : `🗡 The Ides fall at the end of next turn, on your most-connected town (now ${target.name}).`;
    }
    case 'mos': return t === 6 ? 'Mos maiorum: the pomerium opens next turn; roads may then reach past 3 roads.' : t === 7 ? 'The pomerium is open: roads may now reach past 3 roads from the castra.' : null;
    case 'cincinnatus': return t === T - 1 ? 'Cincinnatus: two turns left to bring legions home to the castra (+7★ each).' : last ? 'Last turn: every legion at the castra is worth +7★.' : null;
    case 'cursus': return t === p ? 'Cursus publicus: last turn of cheap roads.' : t === p + 1 ? 'Cursus publicus: roads now cost 1🪙 more.' : null;
    case 'pax': return !cuts && soon?.cut.length ? `Pax Romana: ${pl(soon.cut.length, 'road')} will be cut on turn ${soon.turn}, losing the +20★. Shield ${soon.cut.length === 1 ? 'it' : 'them'} or reroute.` : null;
    case 'via': {
      if (!soon?.cut.length) return null;
      const path = new Set(longestPath(sc, s)), hit = soon.cut.filter((r) => path.has(r)).length;
      return hit ? `Via Militaris: a forecast cut on turn ${soon.turn} breaks your longest road.` : null;
    }
    case 'lupercalia': return soon?.cut.length ? `Lupercalia: ${pl(soon.cut.length, 'road')} will be cut on turn ${soon.turn}: +4★ each.` : null;
    case 'triumph': case 'devotio': return t === T - 1 ? `Two turns left to march legions ${p}+ roads out.` : null;
    case 'treasury': return last ? 'Last turn: every 🪙 you keep is worth 2★.' : null;
    case 'census': case 'nexus': case 'peace': case 'censor': case 'limes': case 'castella': case 'marius':
      return last ? `Last turn: ${d.title} pays at the end of the game.` : null;
  }
  return null;
}

/** The roads of the longest unbroken line from the castra (the engine's longestRoad, with its path). */
export function longestPath(sc: Scenario, s: State): number[] {
  const adj = sc.towns.map(() => [] as Array<{ to: number; r: number }>);
  for (const r of sc.roads) if (s.built[r.id]) { adj[r.a]!.push({ to: r.b, r: r.id }); adj[r.b]!.push({ to: r.a, r: r.id }); }
  const seen = new Array<boolean>(sc.towns.length).fill(false);
  let best: number[] = [], budget = 200000;
  const cur: number[] = [];
  const dfs = (u: number) => {
    if (--budget < 0) return;
    if (cur.length > best.length) best = cur.slice();
    seen[u] = true;
    for (const { to, r } of adj[u]!) if (!seen[to]) { cur.push(r); dfs(to); cur.pop(); }
    seen[u] = false;
  };
  dfs(sc.castra);
  return best;
}

/** Roads from the castra to every town over built roads (Infinity when not linked). */
function roadDist(sc: Scenario, s: State): number[] {
  const d = new Array<number>(sc.towns.length).fill(Infinity); d[sc.castra] = 0;
  const q = [sc.castra];
  while (q.length) {
    const u = q.shift()!;
    for (const r of sc.roads) if (s.built[r.id] && (r.a === u || r.b === u)) { const v = r.a === u ? r.b : r.a; if (d[v] === Infinity) { d[v] = d[u]! + 1; q.push(v); } }
  }
  return d;
}

