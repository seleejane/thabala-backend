import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::download.download', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
    findOne: { auth: false, policies: ['global::published-only'] },
  },
});
