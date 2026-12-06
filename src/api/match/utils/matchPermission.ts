// Who may change a match: any logged-in user may enter the result (score / status);
// everything else is for the tournament owner only.
// Kept free of Strapi so it can be unit tested.

export interface MatchForPermission {
    tournament_id?: { user_created?: { id?: number | null } | null } | null;
}

// Fields any logged-in user may change. Everything else (teams, tournament, round...) is owner-only.
export const RESULT_FIELDS = ['score_a', 'score_b', 'match_status', 'team_winner', 'first_serve'] as const;

export function isTournamentOwner(match: MatchForPermission, userId: number): boolean {
    const ownerId = match.tournament_id?.user_created?.id;
    return ownerId != null && Number(ownerId) === Number(userId);
}

export type UpdateDecision = { allowed: true } | { allowed: false; reason: string };

export function canUpdateMatch(
    match: MatchForPermission,
    userId: number | null | undefined,
    data: Record<string, unknown> | null | undefined
): UpdateDecision {
    if (userId == null) return { allowed: false, reason: 'ต้องเข้าสู่ระบบก่อน' };
    if (isTournamentOwner(match, userId)) return { allowed: true };
    const extra = Object.keys(data ?? {}).filter(k => !(RESULT_FIELDS as readonly string[]).includes(k));
    if (extra.length > 0) return { allowed: false, reason: `แก้ได้เฉพาะผลการแข่งขัน (ห้ามแก้ ${extra.join(', ')})` };
    return { allowed: true };
}

export function canDeleteMatch(match: MatchForPermission, userId: number | null | undefined): UpdateDecision {
    if (userId != null && isTournamentOwner(match, userId)) return { allowed: true };
    return { allowed: false, reason: 'เฉพาะผู้จัดเท่านั้นที่ลบแมตช์ได้' };
}
