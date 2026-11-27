export default {
    routes: [
        {
            method: 'POST',
            path: '/email/welcome',
            handler: 'email.sendWelcome',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/email/subscriber-notification',
            handler: 'email.sendSubscriberNotification',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/email/password-reset',
            handler: 'email.sendPasswordReset',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/email/reset-password',
            handler: 'email.resetPassword',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/email/raw',
            handler: 'email.sendRaw',
            config: {
                auth: false,
            },
        },
        {
            method: 'POST',
            path: '/email-tester/test',
            handler: 'email.testEmail',
            config: {
                auth: false,
            },
        },
    ],
};
