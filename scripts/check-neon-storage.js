require('dotenv/config');

const { randomUUID } = require('node:crypto');
const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');
const providerModule = require('@strapi/provider-upload-aws-s3');

async function main() {
  const required = ['AWS_ENDPOINT_URL_S3', 'AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing storage configuration: ${missing.join(', ')}`);
  }

  const checkPublic = process.argv.includes('--public');
  const access = checkPublic ? 'public_read' : 'private';

  if (process.argv.includes('--list-buckets')) {
    const client = new S3Client({
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
      region: process.env.AWS_REGION,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
    });
    const result = await client.send(new ListBucketsCommand({}));
    console.log('Neon buckets:', (result.Buckets || []).map((bucket) => bucket.Name).join(', ') || '(none)');
    return;
  }

  const provider = providerModule.init({
    s3Options: {
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
      region: process.env.AWS_REGION,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      params: {
        Bucket: checkPublic ? (process.env.NEON_BUCKET || 'uploads') : (process.env.NEON_PRIVATE_BUCKET || 'uploads2'),
        ACL: access === 'private' ? 'private' : undefined,
        signedUrlExpires: Number(process.env.NEON_SIGNED_URL_EXPIRES || 3600),
      },
    },
  });

  const file = {
    hash: `storage_check_${randomUUID()}`,
    ext: '.txt',
    mime: 'text/plain',
    buffer: Buffer.from('Neon storage check'),
  };
  let uploaded = false;
  try {
    await provider.upload(file);
    uploaded = true;
    const unsignedResponse = await fetch(file.url);
    if (access === 'private' && unsignedResponse.ok) {
      throw new Error('The private bucket permits unsigned reads');
    }
    if (access === 'public_read' && !unsignedResponse.ok) {
      throw new Error('The public bucket blocks unsigned reads');
    }
    const { url } = access === 'private' ? await provider.getSignedUrl(file) : { url: file.url };
    const response = await fetch(url);
    if (!response.ok || await response.text() !== 'Neon storage check') {
      throw new Error(`Stored object could not be read (HTTP ${response.status})`);
    }
    console.log(`Neon storage upload and ${access} read succeeded.`);
  } finally {
    if (uploaded) {
      await provider.delete(file);
      console.log('Temporary check object removed.');
    }
  }
}

main().catch((error) => {
  // Avoid printing SDK request details or signed URLs into logs.
  const detail = error.message?.startsWith('The bucket ') ? `: ${error.message}` : '';
  console.error(`Storage check failed: ${error.name || 'Error'}${error.$metadata?.httpStatusCode ? ` (HTTP ${error.$metadata.httpStatusCode})` : ''}${detail}`);
  process.exitCode = 1;
});
