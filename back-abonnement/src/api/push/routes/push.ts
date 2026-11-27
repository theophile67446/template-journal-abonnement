export default {
    routes: [
        {
            method: 'POST',
            path: '/push/register-token',
            handler: 'push.registerToken',
            config: {
                auth: false,
                policies: [],
            },
        },
        {
            method: 'POST',
            path: '/push/unregister-token',
            handler: 'push.unregisterToken',
            config: {
                auth: false,
                policies: [],
            },
        },
        {
            method: 'POST',
            path: '/push/test',
            handler: 'push.test',
            config: {
                auth: false,
                policies: [],
            },
        },
    ],
};
