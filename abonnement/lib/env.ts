/**
 * Environment variable validation.
 * Imported at build time from next.config.ts to surface missing
 * configuration without blocking local builds.
 */

function required(name: string): string {
    const value = process.env[name];
    if (!value || value.trim().length === 0) {
        throw new Error(
            `Missing required environment variable: ${name}. ` +
            `Add it to .env.local (development) or your hosting provider (production).`
        );
    }
    return value;
}

function optional(name: string, fallback: string): string {
    return process.env[name] || fallback;
}

export function validateEnv() {
    // Keep validation non-fatal during builds so the app can compile
    // before secrets are provisioned. Enable strict validation explicitly
    // when needed in CI or production hardening workflows.
    const strict = process.env.STRICT_ENV_VALIDATION === "true";

    if (strict && process.env.NODE_ENV === "production") {
        required("STRAPI_API_TOKEN");

        // R2 validation en production stricte
        const r2Endpoint = required("R2_ENDPOINT");
        required("R2_ACCESS_KEY_ID");
        required("R2_SECRET_ACCESS_KEY");

        // Valider que R2_ENDPOINT est une URL HTTPS
        try {
            const url = new URL(r2Endpoint);
            if (url.protocol !== "https:") {
                throw new Error("R2_ENDPOINT must use HTTPS");
            }
        } catch (e) {
            if (e instanceof TypeError) {
                throw new Error(`Invalid R2_ENDPOINT URL: ${r2Endpoint}`);
            }
            throw e;
        }
    }

    return {
        STRAPI_URL: optional("STRAPI_URL", "http://localhost:1337"),
        STRAPI_API_TOKEN: process.env.STRAPI_API_TOKEN || "",
        SESSION_SECRET: optional("SESSION_SECRET", ""),
        NEXT_PUBLIC_CT_URL: optional("NEXT_PUBLIC_CT_URL", "http://localhost:3000"),
        COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || "",
        SSO_SHARED_SECRET: process.env.SSO_SHARED_SECRET || "",
        SSO_CORS_ORIGINS: process.env.SSO_CORS_ORIGINS || "",
        R2_ENDPOINT: process.env.R2_ENDPOINT || "",
        R2_BUCKET_NAME: optional("R2_BUCKET_NAME", "ct-editions-images"),
        NEXT_PUBLIC_R2_PUBLIC_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || "",
    };
}
