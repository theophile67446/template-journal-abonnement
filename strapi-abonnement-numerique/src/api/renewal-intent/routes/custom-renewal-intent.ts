export default {
    routes: [
        {
            method: 'POST',
            path: '/renewal-intents/start',
            handler: 'renewal-intent.start',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/renewal-intents/:id/payments',
            handler: 'renewal-intent.initiatePayment',
            config: { auth: false },
        },
    ],
};
