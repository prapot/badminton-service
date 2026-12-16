import { describe, it, expect } from 'vitest';
import { latestSessionStart, previousStandings, SESSION_GAP_MS } from './rankMovement';

const H = 60 * 60 * 1000;

describe('latestSessionStart', () => {
    it('returns null with no results', () => {
        expect(latestSessionStart([])).toBeNull();
    });

    it('returns the first result of the latest session', () => {
        const lastWeek = [0, 1 * H, 2 * H];
        const tonight = [168 * H, 169 * H, 170 * H];
        expect(latestSessionStart([...tonight, ...lastWeek])).toBe(168 * H);
    });

    it('keeps a session that runs past midnight together', () => {
        // 19:00 → 01:00, never more than an hour apart
        const times = [19, 20, 21, 22, 23, 24, 25].map(h => h * H);
        expect(latestSessionStart(times)).toBe(19 * H);
    });

    it('splits only on gaps longer than the limit', () => {
        expect(latestSessionStart([0, SESSION_GAP_MS])).toBe(0);
        expect(latestSessionStart([0, SESSION_GAP_MS + 1])).toBe(SESSION_GAP_MS + 1);
    });

    it('ignores order and invalid times', () => {
        expect(latestSessionStart([170 * H, NaN, 0, 168 * H])).toBe(168 * H);
    });
});

describe('previousStandings', () => {
    const ranking = { id: 10, userId: 1, ranking_points: 800, win: 5, lose: 3, match_played: 8, win_streak: 2 };

    it('rebuilds stats from before the session', () => {
        const prev = previousStandings([ranking], [
            { id: 2, rankingId: 10, rp_change: 100, is_win: true, win_streak_before: 0 },
            { id: 1, rankingId: 10, rp_change: -50, is_win: false, win_streak_before: 3 },
            { id: 3, rankingId: 10, rp_change: 100, is_win: true, win_streak_before: 1 },
        ]);
        expect(prev).toEqual({ 1: { ranking_points: 650, win: 3, lose: 2, match_played: 5, win_streak: 3 } });
    });

    it('marks a first-time player with match_played 0', () => {
        const fresh = { id: 11, userId: 2, ranking_points: 100, win: 1, lose: 0, match_played: 1, win_streak: 1 };
        const prev = previousStandings([fresh], [{ id: 5, rankingId: 11, rp_change: 100, is_win: true, win_streak_before: 0 }]);
        expect(prev[2]).toEqual({ ranking_points: 0, win: 0, lose: 0, match_played: 0, win_streak: 0 });
    });

    it('leaves out players who did not play in the session', () => {
        const idle = { id: 12, userId: 3, ranking_points: 300, win: 2, lose: 1, match_played: 3, win_streak: 0 };
        expect(previousStandings([ranking, idle], [{ id: 1, rankingId: 10, rp_change: 100, is_win: true }])).not.toHaveProperty('3');
    });

    it('treats missing numbers as 0 and never goes below 0', () => {
        const prev = previousStandings([{ id: 10, userId: 1 }], [{ id: 1, rankingId: 10, rp_change: 100, is_win: true, win_streak_before: null }]);
        expect(prev[1]).toEqual({ ranking_points: 0, win: 0, lose: 0, match_played: 0, win_streak: 0 });
    });
});
