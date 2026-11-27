/**
 * Only the tournament owner or a player in the match may update it; only the owner may delete it.
 * Creating matches stays open by design (see create-endless-match).
 */
import { errors } from '@strapi/utils';
import { canDeleteMatch, canUpdateMatch } from '../utils/matchPermission';

export default async (policyContext, _config, { strapi }) => {
    const documentId = policyContext.params?.id;
    const userId = policyContext.state?.user?.id;
    if (!documentId) return false;

    const match = await strapi.documents('api::match.match').findOne({
        documentId,
        populate: {
            tournament_id: { populate: { user_created: { fields: ['id'] } } },
            team_a_id: { populate: { team_players: { populate: { user_id: { fields: ['id'] } } } } },
            team_b_id: { populate: { team_players: { populate: { user_id: { fields: ['id'] } } } } },
        },
    });
    if (!match) return true; // let the controller answer 404

    const isDelete = policyContext.request?.method === 'DELETE';
    const decision = isDelete
        ? canDeleteMatch(match, userId)
        : canUpdateMatch(match, userId, policyContext.request?.body?.data);

    if (decision.allowed === false) throw new errors.PolicyError(decision.reason);
    return true;
};
