/**
 * match router
 */

import { factories } from '@strapi/strapi';

// แก้ผล: เฉพาะผู้จัดหรือผู้เล่นในแมตช์ · ลบ: เฉพาะผู้จัด (ดู policies/can-edit-match)
export default factories.createCoreRouter('api::match.match', {
    config: {
        update: { policies: ['api::match.can-edit-match'] },
        delete: { policies: ['api::match.can-edit-match'] },
    },
});
