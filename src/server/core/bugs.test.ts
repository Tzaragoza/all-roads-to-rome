import { expect } from 'vitest';
import { test } from '../test';
import { BugLimit, BUG_TTL_DAYS, deleteBugsBy, listBugs, newBugCount, setBugStatus, submitBug } from './bugs';
import { BUG_LIMITS } from '../../shared/bugs';
import type { BugContext } from '../../shared/bugs';

const ctx: BugContext = { version: 'v0.0.6', day: '2026-11-21', mode: 'daily', view: 'map', skirmish: null, skin: 'gaul', turn: 6, denarii: 19, glory: 80, screen: '390x844@3', agent: 'test', actions: [{ type: 'end' }] };

test('bug reports: stored newest first, counted until marked done, limited per player and per day', async () => {
  const a = await submitBug('aulus', 'Gold goes to 21 then 19', ctx, '2026-11-21', 1000);
  const b = await submitBug(undefined, 'Button overlaps the map', { ...ctx, actions: null }, '2026-11-21', 2000);
  const list = await listBugs(200, 2000); // as of the reports' own (test) time: older than 90 days would be pruned
  expect(list.map((r) => r.id)).toEqual([b, a]);
  expect(list[1]!).toMatchObject({ user: 'aulus', status: 'new', ctx: { turn: 6, actions: [{ type: 'end' }] } });
  expect(list[0]!.user).toBeNull();
  expect(await newBugCount()).toBe(2);
  await setBugStatus(a, 'done');
  await setBugStatus(a, 'done'); // twice: counted once
  expect(await newBugCount()).toBe(1);
  await setBugStatus(a, 'new');
  expect(await newBugCount()).toBe(2);
  for (let k = 1; k < BUG_LIMITS.perUser; k++) await submitBug('aulus', `report ${k}`, ctx, '2026-11-21');
  await expect(submitBug('aulus', 'one too many', ctx, '2026-11-21')).rejects.toBeInstanceOf(BugLimit);
  await expect(submitBug('aulus', 'next day is fine', ctx, '2026-11-22')).resolves.toBeTypeOf('string');
});

test(`bug reports: kept ${BUG_TTL_DAYS} days, then dropped (the count of new ones follows); a player's own can be deleted`, async () => {
  const day = 86400_000, t0 = Date.UTC(2026, 10, 1);
  const old = await submitBug('brutus', 'old', ctx, '2026-11-01', t0);
  const done = await submitBug('cassius', 'old but closed', ctx, '2026-11-01', t0 + 1);
  await setBugStatus(done, 'done');
  const recent = await submitBug('brutus', 'recent', ctx, '2026-12-20', t0 + 50 * day);
  const other = await submitBug('cassius', 'recent too', ctx, '2026-12-20', t0 + 50 * day + 1);
  expect(await newBugCount()).toBe(3);
  const later = await listBugs(200, t0 + (BUG_TTL_DAYS + 1) * day); // the two from day 0 are past 90 days
  expect(later.map((r) => r.id).sort()).toEqual([recent, other].sort());
  expect(await newBugCount()).toBe(2); // the expired new one is no longer counted; the closed one never was
  expect(await deleteBugsBy('brutus')).toBe(1);
  expect((await listBugs(200, t0 + (BUG_TTL_DAYS + 1) * day)).map((r) => r.id)).toEqual([other]);
  expect(await newBugCount()).toBe(1);
  void old;
});
