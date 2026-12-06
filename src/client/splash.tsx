import './arlr/splash.css';

import { context, getShareData, navigateToPost, requestExpandedMode } from '@devvit/web/client';
import { keepChallenge, parseChallenge } from './challenge';
import { iconizeHtml } from './arlr/icons';

/** One of the game's drawn icons (icons.ts) in place of an emoji. */
const Ic = ({ e }: { e: string }) => <span className="icw" dangerouslySetInnerHTML={{ __html: iconizeHtml(e) }} />;
import { skirmish } from '../shared/skirmish';
import { StrictMode, useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import type * as React from 'react';
import { createRoot } from 'react-dom/client';
import { addDays, dailyScenario, dateKey, prettyDate } from '../shared/daily';
import { telemetry } from '@devvit/analytics/client/reddit';
import type { DailyPostData } from '../shared/daily';
import type { Faction } from '../shared/engine';

import { trpc } from './trpc';
import type { Action, Scenario } from '../shared/engine';
import { replay, supplied } from '../shared/engine';
import { laurelSvg } from './arlr/laurel';

const TRIBE_COL = ['#f0b81c', '#2f86e0', '#a24fd6', '#d4d4d4']; // the board's tribe colours (app.ts TRIBE_COL), the white one greyed for parchment

/** Today's province, drawn as the card's picture: dashed roads, a soft wash of tribe colour, towns sized by stars, the
 *  castra in red. With `mine`, the roads you built in gold and the towns you lost faded. Still: no idle animation. */
const MiniMap = ({ sc, mine }: { sc: Scenario; mine?: { built: boolean[]; sup: boolean[] } | null | undefined }) => (
  <svg className="minimap" viewBox="-6 -8 112 152" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><filter id="mmsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter></defs>
    <g filter="url(#mmsoft)" opacity={0.22}>
      {sc.towns.filter((t) => t.id !== sc.castra).map((t) => <circle key={t.id} cx={t.x} cy={t.y} r={12} fill={TRIBE_COL[t.tribe % TRIBE_COL.length]} />)}
    </g>
    {sc.roads.map((r) => {
      const A = sc.towns[r.a]!, B = sc.towns[r.b]!;
      return <line key={r.id} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className={mine?.built[r.id] ? 'mm-mine' : 'mm-road'} />;
    })}
    {sc.towns.map((t) =>
      t.id === sc.castra ? (
        <g key={t.id} transform={`translate(${t.x},${t.y})`}><circle r={7.5} className="mm-halo" /><rect x={-4.2} y={-4.2} width={8.4} height={8.4} rx={1.2} className="mm-castra" /><path d="M-2.2 1.6 L0 -2 L2.2 1.6Z" fill="#f3d9a0" /></g>
      ) : (
        <g key={t.id} transform={`translate(${t.x},${t.y})`} opacity={mine && !mine.sup[t.id] ? 0.35 : 1}>
          <circle r={1.9 + t.value * 0.55} fill={TRIBE_COL[t.tribe % TRIBE_COL.length]} className="mm-town" />
          {t.value >= 3 ? <circle r={0.7 + t.value * 0.18} fill="#fff" opacity={0.6} /> : null}
        </g>
      )
    )}
  </svg>
);

/** A count that never outgrows its line: 1282 as is, then 20k+, 1M+ (at most 5 characters). */
export function shortCount(n: number): string {
  if (n < 10_000) return String(n);
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k${n % 1000 ? '+' : ''}`;
  return `${Math.floor(n / 1_000_000)}M${n % 1_000_000 ? '+' : ''}`;
}
/** A rank, kept to 7 characters: #54321, then "top 3%" past 100 000. */
const shortRank = (rank: number, of: number) => (rank < 100_000 ? `#${rank}` : `top ${Math.max(1, Math.ceil((100 * rank) / Math.max(rank, of)))}%`);
const generals = (n: number) => `${shortCount(n)} general${n === 1 ? '' : 's'}`;

/** The card's frame: the map, the kicker, the title (ALL ROADS LEAD TO / ROME), then the state's own content. */
const Card = ({ sc, mine, kicker, children }: { sc: Scenario; mine?: { built: boolean[]; sup: boolean[] } | null; kicker: React.ReactNode; children: React.ReactNode }) => (
  <div className="splash">
    <MiniMap sc={sc} mine={mine} />
    <div className="col">
      <div className="kick">{kicker}</div>
      <h1 className="title" aria-label="All Roads Lead to Rome">
        <span className="tpre" aria-hidden="true"><span className="rule" /><span>All roads lead to</span><span className="rule" /></span>
        <span className="trome" aria-hidden="true">Rome</span>
      </h1>
      {children}
    </div>
  </div>
);
/** The hero: one big button, and what it costs. */
const Hero = ({ onClick, label, sub }: { onClick: (e: MouseEvent<HTMLButtonElement>) => void; label: string; sub: React.ReactNode }) => (
  <button className="hero" onClick={onClick}><b>{label}</b><span>{sub}</span></button>
);
const CaesarFact = ({ par, label = 'Caesar', val = 'score to beat' }: { par: number; label?: string; val?: React.ReactNode }) => (
  <div className="fact"><div className="wr"><span dangerouslySetInnerHTML={{ __html: laurelSvg() }} /><b>{par}</b></div><div><span className="lab">{label}</span><span className="val">{val}</span></div></div>
);

type Init = Awaited<ReturnType<typeof trpc.day.init.query>>;

function postData(): Partial<DailyPostData> {
  try { return (context?.postData as Partial<DailyPostData> | undefined) ?? {}; } catch { return {}; }
}

const FAC_COL: Record<string, string> = { populares: '#8b1a1a', optimates: '#1f5fa8', augures: '#2e6b34' };

/** Time to the next daily post (00:05 UTC), in words; worked out once (a resting card does not tick). */
function nextMapIn(now = Date.now()): string {
  const d = new Date(now), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + (d.getUTCHours() === 0 && d.getUTCMinutes() < 5 ? 0 : 1), 0, 5);
  const min = Math.max(1, Math.round((next - now) / 60000));
  return min < 60 ? `${min} min` : `${Math.round(min / 60)} h`;
}

/** Your roads on today's map: what you had built at dusk in gold, the towns you held in colour. */
function playedMap(sc: Scenario, actions: Action[]) {
  try { const s = replay(sc, actions), sup = supplied(sc, s); return { built: s.built, sup }; } catch { return null; }
}

export const Splash = () => {
  // The post's own data gives the date and faction instantly; the server adds player status.
  const pd = postData();
  const date = pd.date ?? dateKey();
  const { scenario: sc, par } = dailyScenario(date, pd.faction as Faction | undefined);
  const pretty = prettyDate(date);
  const [init, setInit] = useState<Init | null>(null);
  useEffect(() => {
    let alive = true;
    trpc.day.init.query().then((d) => alive && setInit(d)).catch(() => undefined);
    void telemetry?.appReady?.().catch(() => undefined); // Devvit Journeys: the feed card is on screen
    return () => { alive = false; };
  }, []);
  const played = init?.me ?? null;
  const players = init?.leaderboard.players ?? 0;
  const me = init?.username ?? null;
  const avatar = me ? init?.avatars?.[me] : undefined;
  const streak = init?.streak && init.streak.streak > 1 ? init.streak.streak : 0;
  // a live streak that this post would extend: remind, once, in the footer
  const atRisk = !played && init?.streak && init.streak.streak >= 2 && init.streak.last === addDays(date, -1) ? init.streak.streak : 0;
  const open = (e: MouseEvent<HTMLButtonElement>) => requestExpandedMode(e.nativeEvent, 'game');
  const today = date === dateKey();
  // a friend's challenge link: Reddit gives its payload to this card; keep it for the game window (challenge.ts)
  const [ch] = useState(() => {
    let raw: string | undefined, post: string | undefined;
    try { raw = getShareData(); } catch { raw = undefined; }
    try { post = context?.postId; } catch { post = undefined; }
    keepChallenge(raw, post);
    return parseChallenge(raw);
  });
  const chMap = ch?.sk !== undefined ? skirmish(ch.sk) : null;

  if (ch && (chMap || (ch.sk === undefined && !played))) {
    // ---- a challenge: whose, on which map, and the button opens straight into it
    return (
      <Card sc={chMap ? chMap.scenario : sc} kicker={<><Ic e="⚔" /> A challenge from <span className="who">u/{ch.from}</span></>}>
        <Hero onClick={open} label="Take the challenge" sub={<>Beat {ch.score} · {chMap ? `Skirmish map #${chMap.entry.id}` : 'today’s map'}</>} />
        <div className="facts">
          {(chMap ? chMap.entry.par : par) !== null ? <CaesarFact par={(chMap ? chMap.entry.par : par)!} /> : null}
          <div className="fact"><div className="big">{ch.score}</div><div><span className="lab">u/{ch.from}</span><span className="val">to beat</span></div></div>
        </div>
        <div className="foot">{chMap ? <>A one-off map, unranked.{played ? null : <> Today’s campaign stays waiting for you.</>}</> : 'Ranked: one campaign a day.'}{init && !init.username ? <> Log in to Reddit to save your score.</> : null}</div>
      </Card>
    );
  }

  if (pd.demo) {
    const best = init?.leaderboard.me?.score ?? null, champ = init?.leaderboard.board[0];
    return (
      <Card sc={sc} mine={played ? playedMap(sc, played.actions) : null} kicker="The Demo · replay at will">
        <Hero onClick={open} label={played ? 'March again' : 'March on Gaul'} sub="Unranked · as often as you like" />
        {init?.todayPost ? <button className="alt" onClick={() => navigateToPost(init.todayPost as `t3_${string}`)}>Play today’s campaign ›</button> : null}
        <div className="facts">
          {par !== null ? <CaesarFact par={par} /> : null}
          {best !== null ? <div className="fact"><div className="big">{best}</div><div><span className="lab">Your best</span><span className="val">{init?.leaderboard.me ? shortRank(init.leaderboard.me.rank, players) : ''}</span></div></div> : null}
        </div>
        <div className="foot">
          {played || init?.tutorialDone ? null : <>New here? A two-minute guided campaign comes first. </>}
          {champ ? <>{generals(players)} on the board · best <b>{champ.score}</b> by <b className="who">{champ.username}</b></> : null}
          {init && !init.username ? <> Log in to save your runs.</> : null}
        </div>
      </Card>
    );
  }

  if (played) {
    // ---- you have played: your score, on your map
    const beat = par !== null && played.total >= par;
    const rank = init?.leaderboard.me ? `${shortRank(init.leaderboard.me.rank, players)} of ${shortCount(players)}` : '';
    return (
      <Card sc={sc} mine={playedMap(sc, played.actions)} kicker={<>Daily campaign · {pretty}</>}>
        <Hero onClick={open} label="See your campaign" sub={today ? <>Your rank{init?.myVote ? '' : ', tomorrow’s vote'} and Skirmish</> : 'Your map and your rank'} />
        <div className="facts">
          <div className={`fact mine${beat ? ' won' : ''}`}>
            <div className="wr">{beat ? <span dangerouslySetInnerHTML={{ __html: laurelSvg() }} /> : null}<b>{played.total}</b></div>
            <div><span className="lab">{beat ? 'Laurels' : 'Your score'}</span><span className="val">{par !== null ? (beat ? `Caesar: ${par}` : `${par - played.total} short of ${par}`) : rank}</span></div>
          </div>
          <div className="fact">
            {avatar ? <img className="me" src={avatar} alt="" referrerPolicy="no-referrer" onError={(e) => e.currentTarget.remove()} /> : null}
            <div><span className="lab">{today ? 'Today' : 'That day'}</span><span className="val">{rank || generals(players)}</span></div>
          </div>
        </div>
        <div className="foot">{today ? <>Next map in {nextMapIn()}{streak ? <> · <Ic e="🔥" /> {streak}-day streak</> : null}</> : null}</div>
      </Card>
    );
  }

  // ---- an older day's post you didn't play: the campaign is over; point to today's
  if (!today && init) {
    const champ = init.leaderboard.board[0];
    return (
      <Card sc={sc} kicker={<>{pretty} · this campaign is over</>}>
        {init.todayPost ? <Hero onClick={() => navigateToPost(init.todayPost as `t3_${string}`)} label="Today’s campaign" sub="A new map of Gaul every day" /> : <Hero onClick={open} label="Play this day" sub={init.policy === 'practice' ? 'Practice · not ranked' : 'Late · marked ⏱ on the board'} />}
        {init.todayPost ? <button className="alt" onClick={open}>Play this day anyway{init.policy === 'practice' ? ' (practice)' : ' (late)'} ›</button> : null}
        <div className="facts">{par !== null ? <CaesarFact par={par} val="his score that day" /> : null}</div>
        <div className="foot">{players ? <>{generals(players)} marched{champ ? <> · the laurels went to <b className="who">{champ.username}</b> with <b>{champ.score}</b></> : null}</> : 'No general marched that day.'}</div>
      </Card>
    );
  }

  // ---- not played (or not known yet): the invitation; the decree stays sealed until you march
  const fac = sc.decree.faction;
  return (
    <Card sc={sc} kicker={<>Daily campaign · {pretty}</>}>
      <Hero onClick={open} label="March on Gaul" sub="10 turns · about 4 minutes" />
      <div className="facts">
        {par !== null ? <CaesarFact par={par} /> : null}
        {sc.decree.kind === 'none' ? null : (
          <div className="fact"><div className="wax" style={{ background: FAC_COL[fac] ?? '#8b1a1a' }}>SPQR</div><div><span className="lab">Sealed decree</span><span className="val"><span className={`fac ${fac}`}>{fac === 'augures' ? 'Augures' : fac === 'optimates' ? 'Optimates' : 'Populares'}</span></span></div></div>
        )}
      </div>
      <div className="foot">
        {atRisk ? <><span className="risk"><Ic e="🔥" /> {atRisk}-day streak: march today</span>{players ? ' · ' : ''}</> : null}
        {players ? <>{generals(players)} today</> : null}
        {init && !init.username ? <>{atRisk || players ? ' · ' : ''}Log in to Reddit to save your score.</> : null}
      </div>
    </Card>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
