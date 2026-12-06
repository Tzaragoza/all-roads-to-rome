import { afterEach, describe, expect, it, vi } from 'vitest';

let requestExpandedModeMock: ReturnType<typeof vi.fn>;

vi.mock('@devvit/web/client', () => {
  requestExpandedModeMock = vi.fn();
  return {
    context: { username: 'test-user' },
    requestExpandedMode: requestExpandedModeMock,
    getShareData: () => undefined,
    navigateToPost: vi.fn(),
  };
});

vi.mock('./trpc', () => ({
  trpc: { day: { init: { query: () => Promise.reject(new Error('offline')) } } },
}));

afterEach(() => {
  requestExpandedModeMock?.mockReset();
});

describe('Splash', () => {
  it('keeps today\'s decree sealed before you play, and opens the game in expanded mode', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    await import('./splash');
    await new Promise((r) => setTimeout(r, 0));

    expect(document.querySelector('h1')?.getAttribute('aria-label')).toBe('All Roads Lead to Rome');
    // not played: the faction shows, the decree's text does not (it is revealed in the game, by the seal)
    expect(document.body.textContent).toMatch(/Sealed decree/);
    expect(document.querySelector('.drule, .decsmall')).toBeNull();

    const play = document.querySelector<HTMLButtonElement>('button.hero');
    expect(play?.textContent).toMatch(/March on Gaul/);
    expect(play).toBeTruthy();
    play!.click();
    expect(requestExpandedModeMock).toHaveBeenCalledTimes(1);
    expect(requestExpandedModeMock.mock.calls[0]?.[1]).toBe('game');
  });

  it('keeps counts short whatever the crowd', async () => {
    const { shortCount } = await import('./splash');
    expect([1282, 9999, 10_000, 20_431, 123_456, 999_999, 1_000_000, 2_500_000].map(shortCount)).toEqual(['1282', '9999', '10k', '20k+', '123k+', '999k+', '1M', '2M+']);
    for (const n of [0, 1, 99_999, 12_345_678]) expect(shortCount(n).length).toBeLessThanOrEqual(5);
  });
});
