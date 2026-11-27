export default {
    beforeCreate(event: { params: { data: Record<string, unknown> } }) {
        const { data } = event.params;
        if (!data.submittedAt) {
            data.submittedAt = new Date().toISOString();
        }
        if (!data.source) {
            data.source = 'promote-landing';
        }
        if (!data.status) {
            data.status = 'pending';
        }
    },
};
