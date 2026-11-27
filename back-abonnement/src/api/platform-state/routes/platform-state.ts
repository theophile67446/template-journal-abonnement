export default {
    routes: [
        {
            method: 'GET',
            path: '/platform-state/bootstrap',
            handler: 'platform-state.bootstrap',
            config: {
                auth: false,
            },
        },
        {
            method: 'PUT',
            path: '/platform-state/bootstrap',
            handler: 'platform-state.save',
            config: {
                auth: false,
            },
        },
    ],
};