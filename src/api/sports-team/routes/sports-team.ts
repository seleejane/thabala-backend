import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::sports-team.sports-team', {
  config: {
    find: { auth: false, policies: ['global::published-only'] },
    findOne: { auth: false, policies: ['global::published-only'] },
  },
});
