import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => {
  const endpoint = env('AWS_ENDPOINT_URL_S3', '');
  const storageOrigin = endpoint ? new URL(endpoint).origin : null;
  const mediaSources = ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', ...(storageOrigin ? [storageOrigin] : [])];

  return [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", ...(storageOrigin ? [storageOrigin] : [])],
          'img-src': mediaSources,
          'media-src': mediaSources,
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  'strapi::cors',
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  ];
};

export default config;
