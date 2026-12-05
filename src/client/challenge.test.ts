import { beforeEach, expect, test } from 'vitest';
import { keepChallenge, parseChallenge, takeChallenge } from './challenge';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
  };
});

test('challenge payloads parse', () => {
  expect(parseChallenge('193.BlueTiger')).toEqual({ from: 'BlueTiger', score: 193 });
  expect(parseChallenge('212.s217.Blue_Tiger')).toEqual({ from: 'Blue_Tiger', score: 212, sk: 217 });
  expect(parseChallenge('{"from":"a","score":5,"sk":3}')).toEqual({ from: 'a', score: 5, sk: 3 });
  expect(parseChallenge('193.')).toBe(null);
  expect(parseChallenge('garbage')).toBe(null);
  expect(parseChallenge(undefined)).toBe(null);
});

test('the feed card hands the challenge to the game window of the same post, once', () => {
  keepChallenge('212.s217.BlueTiger', 't3_abc', 1000);
  expect(takeChallenge(undefined, 't3_abc', 2000)).toEqual({ from: 'BlueTiger', score: 212, sk: 217 });
  expect(takeChallenge(undefined, 't3_abc', 3000)).toBe(null); // used once
  keepChallenge('212.s217.BlueTiger', 't3_abc', 1000);
  expect(takeChallenge(undefined, 't3_other', 2000)).toBe(null); // another post
  keepChallenge('212.s217.BlueTiger', 't3_abc', 1000);
  expect(takeChallenge(undefined, 't3_abc', 1000 + 31 * 60e3)).toBe(null); // stale
  keepChallenge('5.Old', 't3_abc', 1000);
  expect(takeChallenge('7.New', 't3_abc', 2000)).toEqual({ from: 'New', score: 7 }); // the link's own payload wins
});
