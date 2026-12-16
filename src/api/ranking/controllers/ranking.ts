import { factories } from '@strapi/strapi';
import { latestSessionStart, previousStandings } from '../utils/rankMovement';

export default factories.createCoreController('api::ranking.ranking', ({ strapi }) => ({
    async recalibrateSeason(ctx) {
        try {
            const result = await strapi.service('api::ranking.ranking').recalibrateSeason();
            return ctx.send({ data: result });
        } catch (err) {
            return ctx.internalServerError(err.message);
        }
    },
    /**
     * GET /api/rankings/movement?season=<documentId>
     * Stats from before the latest play session for players who played in it (see utils/rankMovement).
     * Note: recalibrate-season recreates every history with createdAt = now, so right after it
     * the whole season counts as one session (everyone NEW) until the next play day.
     */
    async getMovement(ctx) {
        const season = ctx.query.season;
        if (typeof season !== 'string' || !season) {
            return ctx.badRequest('season is required');
        }
        const inSeason = { ranking: { season: { documentId: season } } };

        const times = await strapi.db.query('api::match-history.match-history').findMany({
            where: inSeason,
            select: ['createdAt'],
        });
        const start = latestSessionStart(times.map((h: any) => new Date(h.createdAt).getTime()));
        if (start === null) {
            return ctx.send({ data: { since: null, players: {} } });
        }
        const since = new Date(start).toISOString();

        const [histories, rankings] = await Promise.all([
            strapi.db.query('api::match-history.match-history').findMany({
                where: { ...inSeason, createdAt: { $gte: since } },
                select: ['id', 'rp_change', 'is_win', 'win_streak_before'],
                populate: { ranking: { select: ['id'] } },
            }),
            strapi.db.query('api::ranking.ranking').findMany({
                where: { season: { documentId: season } },
                select: ['id', 'ranking_points', 'win', 'lose', 'match_played', 'win_streak'],
                populate: { user_id: { select: ['id'] } },
            }),
        ]);

        const players = previousStandings(
            rankings.filter((r: any) => r.user_id?.id).map((r: any) => ({ ...r, userId: r.user_id.id })),
            histories.filter((h: any) => h.ranking?.id).map((h: any) => ({ ...h, rankingId: h.ranking.id })),
        );
        return ctx.send({ data: { since, players } });
    },
    async getLifetimeStats(ctx) {
        const { userId } = ctx.query;
        
        if (!userId) {
            return ctx.badRequest('userId is required');
        }
        const rankings = await strapi.db.query('api::ranking.ranking').findMany({
            where: { user_id: userId },
            orderBy: { createdAt: 'desc' }
        });
        if (!rankings || rankings.length === 0) {
            return ctx.send({ data: null });
        }
        const latestRank = rankings[0];
        
        const lifetimeStats = rankings.reduce((acc, curr) => ({
            match_played: (acc.match_played || 0) + (curr.match_played || 0),
            win: (acc.win || 0) + (curr.win || 0),
            lose: (acc.lose || 0) + (curr.lose || 0),
        }), { match_played: 0, win: 0, lose: 0 });
        return ctx.send({
            data: {
                rank: latestRank.rank,
                stars: latestRank.stars,
                brave_points: latestRank.brave_points,
                ...lifetimeStats
            }
        });
    }
}));
