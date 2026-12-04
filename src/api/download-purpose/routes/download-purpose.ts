import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::download-purpose.download-purpose', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
    findOne: { auth: false, policies: ['global::published-only'] },
  },
});
