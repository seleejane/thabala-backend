import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::business-category.business-category', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
    findOne: { auth: false, policies: ['global::published-only'] },
  },
});
