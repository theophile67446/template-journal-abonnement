import type { Core } from '@strapi/strapi';

const config: Core.Config.Middlewares = [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            process.env.R2_PUBLIC_URL,
          ].filter(Boolean),
          'media-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            process.env.R2_PUBLIC_URL,
          ].filter(Boolean),
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        'https://abonnement-cameroun-tribune-rknl.vercel.app',
        'https://srv1603650.hstgr.cloud',
        'https://srv1603650.hstgr.cloud:444',
        'https://srv1603650.hstgr.cloud:446',
      ],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      headers: ['Content-Type', 'Authorization', 'Accept', 'Range', 'X-Account-Id', 'X-Account-Type'],
      keepHeaderOnError: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  'global::auth-check',
  {
    name: 'global::rate-limit',
    config: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 10,
      paths: [
        '/api/auth/login',
        '/api/auth/2fa/verify',
        '/api/auth/2fa/setup',
        '/api/auth/2fa/confirm',
        '/api/auth/2fa/disable',
        '/api/email/password-reset',
        '/api/email/reset-password',
        '/api/password-resets/complete-email',
        '/api/password-resets/change-forced-password',
        '/api/password-resets/subscribers',
        '/api/subscribers/verify-default-password',
        '/api/subscribers/:id/reset-default-password',
        '/api/email/welcome',
        '/api/email/subscriber-notification',
      ],
    },
  },
];

export default config;
