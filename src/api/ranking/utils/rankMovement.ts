/**
 * Rank movement (▲/▼ on the leaderboard): rebuild each player's standing from before the latest play session.
 *
 * The frontend sorts these "previous stats" with the same comparator as the live board, so the
 * arrows always match the positions shown. Only players who played in the latest session are returned;
 * everyone else's previous stats equal their current ones.
 */

/** A pause longer than this between results starts a new play session (handles sessions past midnight) */
export const SESSION_GAP_MS = 6 * 60 * 60 * 1000;

/** Start of the latest play session: walk back from the newest result until a gap longer than `gapMs`. */
export function latestSessionStart(times: number[], gapMs = SESSION_GAP_MS): number | null {
    const sorted = times.filter(Number.isFinite).sort((a, b) => b - a);
    if (sorted.length === 0) return null;
    let start = sorted[0];
    for (const t of sorted.slice(1)) {
        if (start - t > gapMs) break;
        start = t;
    }
    return start;
}

export interface MovementRanking {
    id: number;
    userId: number;
    ranking_points?: number | null;
    win?: number | null;
    lose?: number | null;
    match_played?: number | null;
    win_streak?: number | null;
}

export interface MovementHistory {
    id: number;
    rankingId: number;
    rp_change?: number | null;
    is_win?: boolean | null;
    win_streak_before?: number | null;
}

export interface PrevStats {
    ranking_points: number;
    win: number;
    lose: number;
    match_played: number;
    win_streak: number;
}

/**
 * Previous stats per userId for players with results in the session.
 * RP = current − sum of the session's rp_change, so a reverted match (history deleted) stays consistent.
 * match_played 0 = the player had no standing yet (shown as NEW).
 */
export function previousStandings(rankings: MovementRanking[], sessionHistories: MovementHistory[]): Record<number, PrevStats> {
    const n = (v: number | null | undefined) => Number(v || 0);
    const byRanking = new Map<number, MovementHistory[]>();
    for (const h of sessionHistories) {
        const list = byRanking.get(h.rankingId) ?? [];
        list.push(h);
        byRanking.set(h.rankingId, list);
    }

    const prev: Record<number, PrevStats> = {};
    for (const r of rankings) {
        const hs = byRanking.get(r.id);
        if (!hs?.length) continue;
        hs.sort((a, b) => a.id - b.id);
        const wins = hs.filter(h => h.is_win === true).length;
        const losses = hs.length - wins;
        const rpGained = hs.reduce((sum, h) => sum + n(h.rp_change), 0);
        prev[r.userId] = {
            ranking_points: Math.max(0, n(r.ranking_points) - rpGained),
            win: Math.max(0, n(r.win) - wins),
            lose: Math.max(0, n(r.lose) - losses),
            match_played: Math.max(0, n(r.match_played) - hs.length),
            win_streak: n(hs[0].win_streak_before),
        };
    }
    return prev;
}
