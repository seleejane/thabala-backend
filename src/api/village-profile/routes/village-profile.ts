import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::village-profile.village-profile', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
  },
});
