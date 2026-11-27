export default {
    routes: [
        {
            method: 'POST',
            path: '/import/preview',
            handler: 'import.preview',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/import/execute',
            handler: 'import.execute',
            config: {
                auth: false,
            },
        },
    ],
};
