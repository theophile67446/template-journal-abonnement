import { hashPassword, isHashed } from '../../../../utils/password';
import { normalizeSubscriberOrganizationData } from '../../../../utils/organization-link';

export default {
    async beforeCreate(event: any) {
        const { data } = event.params;
        if (data.password && !isHashed(data.password)) {
            data.password = await hashPassword(data.password);
        }
        if (data.defaultPasswordHash && !isHashed(data.defaultPasswordHash)) {
            data.defaultPasswordHash = await hashPassword(data.defaultPasswordHash);
        }
        await normalizeSubscriberOrganizationData(strapi, data);
    },

    async beforeUpdate(event: any) {
        const { data } = event.params;
        if (data.password && !isHashed(data.password)) {
            data.password = await hashPassword(data.password);
        }
        if (data.defaultPasswordHash && !isHashed(data.defaultPasswordHash)) {
            data.defaultPasswordHash = await hashPassword(data.defaultPasswordHash);
        }
        await normalizeSubscriberOrganizationData(strapi, data);
    },
};
