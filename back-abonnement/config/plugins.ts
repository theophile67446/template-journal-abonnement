import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => {
  const r2AccessKey = env('R2_ACCESS_KEY_ID', '');
  const r2SecretKey = env('R2_SECRET_ACCESS_KEY', '');
  const r2Bucket = env('R2_BUCKET', '');
  const r2Endpoint = env('R2_ENDPOINT', '');
  const r2PublicUrl = env('R2_PUBLIC_URL', '');
  // Optional prefix inside the bucket (e.g. "editions/"). Trailing slash stripped.
  const r2RootPath = (env('R2_ROOT_PATH', '') || '').replace(/^\/+|\/+$/g, '');

  const credsPresent = !!(r2AccessKey && r2SecretKey && r2Bucket && r2Endpoint);
  const useR2 = credsPresent && !!r2PublicUrl;

  if (credsPresent && !r2PublicUrl) {
    console.error(
      '[upload] R2 credentials are set but R2_PUBLIC_URL is missing. ' +
      'Refusing to enable R2 — public file URLs would be broken. ' +
      'Falling back to local storage until R2_PUBLIC_URL is provided.',
    );
  } else if (!credsPresent) {
    console.warn(
      '[upload] R2 credentials missing — falling back to local storage. ' +
      'Required env: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT, R2_PUBLIC_URL.',
    );
  } else {
    console.info(
      `[upload] R2 storage enabled. bucket="${r2Bucket}" endpoint="${r2Endpoint}" publicUrl="${r2PublicUrl}"${r2RootPath ? ` rootPath="${r2RootPath}/"` : ''}`,
    );
  }

  return {
    upload: {
      config: {
        // Per-file upload size cap (PDFs editions can be large).
        sizeLimit: 250 * 1024 * 1024, // 250 MB
        // Strapi v5 cleans dropped files; tweak breakpoints to keep things sane.
        breakpoints: {
          large: 1000,
          medium: 750,
          small: 500,
          thumbnail: 245,
        },
        ...(useR2
          ? {
            provider: 'aws-s3',
            providerOptions: {
              // Base URL used to build the public href returned to clients.
              // For Cloudflare R2, this is your public bucket URL
              // (e.g. https://pub-xxxxxx.r2.dev or your custom domain).
              baseUrl: r2PublicUrl.replace(/\/$/, ''),
              ...(r2RootPath ? { rootPath: r2RootPath } : {}),
              s3Options: {
                credentials: {
                  accessKeyId: r2AccessKey,
                  secretAccessKey: r2SecretKey,
                },
                region: 'auto',
                endpoint: r2Endpoint,
                // R2 requires path-style addressing.
                forcePathStyle: true,
                params: {
                  Bucket: r2Bucket,
                },
              },
            },
            actionOptions: {
              // Let the provider compute Content-Type / Content-Disposition.
              upload: {},
              uploadStream: {},
              delete: {},
            },
          }
          : {
            providerOptions: {
              localServer: {
                maxage: 300000,
              },
            },
          }),
      },
    },
  };
};

export default config;
