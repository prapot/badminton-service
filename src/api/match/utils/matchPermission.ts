// Who may change a match (score / status) — the tournament owner, or a player in that match.
// Kept free of Strapi so it can be unit tested.

export interface MatchForPermission {
    tournament_id?: { user_created?: { id?: number | null } | null } | null;
    team_a_id?: { team_players?: { user_id?: { id?: number | null } | null }[] | null } | null;
    team_b_id?: { team_players?: { user_id?: { id?: number | null } | null }[] | null } | null;
}

// Fields a player in the match may change. Everything else (teams, tournament, round...) is owner-only.
export const PLAYER_EDITABLE_FIELDS = ['score_a', 'score_b', 'match_status', 'team_winner', 'first_serve'] as const;

export function isTournamentOwner(match: MatchForPermission, userId: number): boolean {
    const ownerId = match.tournament_id?.user_created?.id;
    return ownerId != null && Number(ownerId) === Number(userId);
}

export function isPlayerInMatch(match: MatchForPermission, userId: number): boolean {
    return [match.team_a_id, match.team_b_id].some(team =>
        team?.team_players?.some(tp => tp.user_id?.id != null && Number(tp.user_id.id) === Number(userId))
    );
}

export type UpdateDecision = { allowed: true } | { allowed: false; reason: string };

export function canUpdateMatch(
    match: MatchForPermission,
    userId: number | null | undefined,
    data: Record<string, unknown> | null | undefined
): UpdateDecision {
    if (userId == null) return { allowed: false, reason: 'ต้องเข้าสู่ระบบก่อน' };
    if (isTournamentOwner(match, userId)) return { allowed: true };
    if (!isPlayerInMatch(match, userId)) {
        return { allowed: false, reason: 'เฉพาะผู้เล่นในแมตช์นี้หรือผู้จัดเท่านั้นที่แก้ผลได้' };
    }
    const extra = Object.keys(data ?? {}).filter(k => !(PLAYER_EDITABLE_FIELDS as readonly string[]).includes(k));
    if (extra.length > 0) return { allowed: false, reason: `ผู้เล่นแก้ได้เฉพาะผลการแข่งขัน (ห้ามแก้ ${extra.join(', ')})` };
    return { allowed: true };
}

export function canDeleteMatch(match: MatchForPermission, userId: number | null | undefined): UpdateDecision {
    if (userId != null && isTournamentOwner(match, userId)) return { allowed: true };
    return { allowed: false, reason: 'เฉพาะผู้จัดเท่านั้นที่ลบแมตช์ได้' };
}
