/**
 * match router
 */

import { factories } from '@strapi/strapi';

// แก้ผล: ทุกคนที่ล็อกอิน · แก้ทีม/ฟิลด์อื่น และลบ: เฉพาะผู้จัด (ดู policies/can-edit-match)
export default factories.createCoreRouter('api::match.match', {
    config: {
        update: { policies: ['api::match.can-edit-match'] },
        delete: { policies: ['api::match.can-edit-match'] },
    },
});
