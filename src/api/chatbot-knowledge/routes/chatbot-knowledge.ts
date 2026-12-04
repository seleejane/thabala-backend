import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::chatbot-knowledge.chatbot-knowledge', { config: { find: { auth: false, policies: ['global::published-only'] } } });
