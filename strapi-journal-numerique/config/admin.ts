import type { Core } from '@strapi/strapi';

const DAY = 60 * 60 * 24;

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET'),
    sessions: {
      accessTokenLifespan: 8 * 60 * 60,
      idleSessionLifespan: DAY,
      maxSessionLifespan: 30 * DAY,
      maxRefreshTokenLifespan: 30 * DAY,
      idleRefreshTokenLifespan: 14 * DAY,
    },
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY'),
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
  },
});

export default config;
