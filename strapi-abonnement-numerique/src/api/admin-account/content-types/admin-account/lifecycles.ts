import { hashPassword, isHashed } from '../../../../utils/password';

export default {
    async beforeCreate(event: any) {
        const { data } = event.params;
        if (data.password && !isHashed(data.password)) {
            data.password = await hashPassword(data.password);
        }
    },

    async beforeUpdate(event: any) {
        const { data } = event.params;
        if (data.password && !isHashed(data.password)) {
            data.password = await hashPassword(data.password);
        }
    },
};
