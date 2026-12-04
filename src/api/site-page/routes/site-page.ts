import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::site-page.site-page', { config: { find: { auth: false, policies: ['global::published-only'] }, findOne: { auth: false, policies: ['global::published-only'] } } });
