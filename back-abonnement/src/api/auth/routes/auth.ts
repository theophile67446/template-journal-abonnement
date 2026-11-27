export default {
    routes: [
        {
            method: 'POST',
            path: '/auth/login',
            handler: 'auth.login',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/2fa/verify',
            handler: 'auth.verify2FA',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/2fa/setup',
            handler: 'auth.setup2FA',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/2fa/confirm',
            handler: 'auth.confirm2FA',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/2fa/disable',
            handler: 'auth.disable2FA',
            config: { auth: false },
        },
        {
            method: 'GET',
            path: '/auth/signup/status',
            handler: 'auth.signupStatus',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/signup/request-otp',
            handler: 'auth.requestSignupOtp',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/signup/verify-otp',
            handler: 'auth.verifySignupOtp',
            config: { auth: false },
        },
        {
            method: 'POST',
            path: '/auth/signup/complete',
            handler: 'auth.completeSignup',
            config: { auth: false },
        },
    ],
};
