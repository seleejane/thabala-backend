import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::government-service.government-service', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
    findOne: { auth: false, policies: ['global::published-only'] },
  },
});
