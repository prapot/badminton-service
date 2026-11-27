import { describe, it, expect } from 'vitest';
import { canUpdateMatch, canDeleteMatch, MatchForPermission } from './matchPermission';

const OWNER = 1;
const PLAYER_A = 10;
const PLAYER_B = 20;
const STRANGER = 99;

const match: MatchForPermission = {
    tournament_id: { user_created: { id: OWNER } },
    team_a_id: { team_players: [{ user_id: { id: PLAYER_A } }, { user_id: null }] }, // second is a guest
    team_b_id: { team_players: [{ user_id: { id: PLAYER_B } }] },
};

const score = { score_a: 21, score_b: 15, match_status: 'done', team_winner: 'abc' };

describe('canUpdateMatch', () => {
    it('rejects anonymous users', () => {
        expect(canUpdateMatch(match, null, score).allowed).toBe(false);
    });

    it('lets the owner change anything', () => {
        expect(canUpdateMatch(match, OWNER, { ...score, team_a_id: 'x', round: 2 }).allowed).toBe(true);
    });

    it('lets a player on either team enter or edit the score', () => {
        expect(canUpdateMatch(match, PLAYER_A, score).allowed).toBe(true);
        expect(canUpdateMatch(match, PLAYER_B, score).allowed).toBe(true);
    });

    it('lets a player cancel their own match', () => {
        expect(canUpdateMatch(match, PLAYER_A, { match_status: 'cancelled' }).allowed).toBe(true);
    });

    it('rejects a player outside the match', () => {
        expect(canUpdateMatch(match, STRANGER, score).allowed).toBe(false);
    });

    it('rejects a player changing teams or other non-result fields', () => {
        const d = canUpdateMatch(match, PLAYER_A, { ...score, team_b_id: 'other' });
        expect(d.allowed).toBe(false);
    });

    it('compares ids across number/string forms', () => {
        const m = { ...match, tournament_id: { user_created: { id: '1' as unknown as number } } };
        expect(canUpdateMatch(m, OWNER, { round: 1 }).allowed).toBe(true);
    });

    it('rejects everyone but anonymous-safe when the tournament has no owner', () => {
        const m = { ...match, tournament_id: { user_created: null } };
        expect(canUpdateMatch(m, STRANGER, score).allowed).toBe(false);
        expect(canUpdateMatch(m, PLAYER_A, score).allowed).toBe(true);
    });
});

describe('canDeleteMatch', () => {
    it('only the owner may delete', () => {
        expect(canDeleteMatch(match, OWNER).allowed).toBe(true);
        expect(canDeleteMatch(match, PLAYER_A).allowed).toBe(false);
        expect(canDeleteMatch(match, null).allowed).toBe(false);
    });
});
