import path from 'path';
import type { Core } from '@strapi/strapi';
import { isDatabaseClientKind } from '@strapi/database';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Database => {
  const client = env('DATABASE_CLIENT', 'sqlite');

  if (!isDatabaseClientKind(client)) {
    throw new Error(
      `Unsupported DATABASE_CLIENT: ${client}. Use "postgres", "mysql", or "sqlite".`
    );
  }

  // An empty DATABASE_FILENAME would resolve to the app root, so it falls back to the default file
  const sqliteFilename = env('DATABASE_FILENAME', '');

  let postgresUrl = env('DATABASE_URL', '');
  let enableChannelBinding = env.bool('DATABASE_ENABLE_CHANNEL_BINDING', false);

  if (client === 'postgres' && postgresUrl) {
    const url = new URL(postgresUrl);

    // Neon exposes the same compute/database without the -pooler suffix.
    // Strapi performs migrations and uses session-level search_path settings.
    if (env.bool('DATABASE_NEON_DIRECT', false) && url.hostname.endsWith('.neon.tech')) {
      url.hostname = url.hostname.replace(/-pooler(?=\.)/, '');
    }

    // node-postgres enables SCRAM channel binding through its client option.
    if (url.searchParams.get('channel_binding') === 'require') {
      enableChannelBinding = true;
    }

    // Preserve certificate verification even if a future pg release changes
    // the meaning of sslmode=require. Keep the original URL in the .env file.
    if (url.searchParams.get('sslmode') === 'require' && env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true)) {
      url.searchParams.set('sslmode', 'verify-full');
    }

    postgresUrl = url.toString();
  }

  const connections: Record<Core.Config.Database.ClientKind, Core.Config.Database['connection']> = {
    mysql: {
      client: 'mysql',
      connection: {
        host: env('DATABASE_HOST', 'localhost'),
        port: env.int('DATABASE_PORT', 3306),
        database: env('DATABASE_NAME', 'strapi'),
        user: env('DATABASE_USERNAME', 'strapi'),
        password: env('DATABASE_PASSWORD', 'strapi'),
        ssl: env.bool('DATABASE_SSL', false) && {
          key: env('DATABASE_SSL_KEY', undefined),
          cert: env('DATABASE_SSL_CERT', undefined),
          ca: env('DATABASE_SSL_CA', undefined),
          capath: env('DATABASE_SSL_CAPATH', undefined),
          cipher: env('DATABASE_SSL_CIPHER', undefined),
          rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
        },
      },
      pool: { min: env.int('DATABASE_POOL_MIN', 2), max: env.int('DATABASE_POOL_MAX', 10) },
    },
    postgres: {
      client: 'postgres',
      connection: {
        connectionString: postgresUrl,
        enableChannelBinding,
        connectionTimeoutMillis: env.int('DATABASE_CONNECT_TIMEOUT', 30000),
        host: env('DATABASE_HOST', 'localhost'),
        port: env.int('DATABASE_PORT', 5432),
        database: env('DATABASE_NAME', 'strapi'),
        user: env('DATABASE_USERNAME', 'strapi'),
        password: env('DATABASE_PASSWORD', 'strapi'),
        ssl: env.bool('DATABASE_SSL', false) && {
          key: env('DATABASE_SSL_KEY', undefined),
          cert: env('DATABASE_SSL_CERT', undefined),
          ca: env('DATABASE_SSL_CA', undefined),
          capath: env('DATABASE_SSL_CAPATH', undefined),
          cipher: env('DATABASE_SSL_CIPHER', undefined),
          rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
        },
        schema: env('DATABASE_SCHEMA', 'public'),
      },
      pool: {
        min: env.int('DATABASE_POOL_MIN', 2),
        max: env.int('DATABASE_POOL_MAX', 10),
        createTimeoutMillis: env.int('DATABASE_POOL_CREATE_TIMEOUT', 60000),
      },
    },
    sqlite: {
      client: 'sqlite',
      connection: {
        filename: path.join(
          __dirname,
          '..',
          '..',
          sqliteFilename === '' ? '.tmp/data.db' : sqliteFilename
        ),
      },
      useNullAsDefault: true,
    },
  };

  return {
    connection: {
      ...connections[client],
      acquireConnectionTimeout: env.int('DATABASE_CONNECTION_TIMEOUT', 60000),
    },
  };
};

export default config;
