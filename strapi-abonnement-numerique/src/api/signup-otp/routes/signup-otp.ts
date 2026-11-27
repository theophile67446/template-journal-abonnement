import { factories } from '@strapi/strapi';

// Internal-only: there is no public route for this collection. All access goes
// through the dedicated /auth/signup/* controller in the auth API.
export default factories.createCoreRouter('api::signup-otp.signup-otp' as any);
