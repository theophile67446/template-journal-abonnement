export default {
    routes: [
        {
            method: 'POST',
            path: '/payment-transactions/:id/recheck',
            handler: 'payment-transaction.recheck',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/payment-transactions/:id/confirm',
            handler: 'payment-transaction.confirm',
            config: { auth: false },
        },
    ],
};
