import type { Core } from '@strapi/strapi';
import s3Provider, { type File as S3File } from '@strapi/provider-upload-aws-s3';

function isFileInPublicBucket(file: S3File, endpoint: string, bucket: string) {
  if (!file.url) return false;
  try {
    const fileUrl = new URL(file.url);
    const storageUrl = new URL(endpoint);
    return fileUrl.origin === storageUrl.origin && fileUrl.pathname.startsWith(`/${bucket}/`);
  } catch {
    return false;
  }
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const endpoint = process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
      throw new Error('Neon storage endpoint, region, and S3 credentials are required');
    }

    const publicBucket = process.env.NEON_BUCKET || 'uploads';
    const publicProvider = s3Provider.init({
      s3Options: {
        credentials: { accessKeyId, secretAccessKey },
        endpoint,
        region,
        forcePathStyle: true,
        params: { Bucket: publicBucket, ACL: undefined },
      },
    });

    // Strapi keeps the same aws-s3 provider name for existing public files.
    // Its default provider now targets uploads2; route deletion and replacement
    // of older public files back to the bucket where they actually reside.
    const privateProvider = strapi.plugin('upload').provider;
    const privateDelete = privateProvider.delete.bind(privateProvider);
    const privateReplace = privateProvider.replace.bind(privateProvider);
    const privateReplaceStream = privateProvider.replaceStream.bind(privateProvider);
    const isPublic = (file: S3File) => isFileInPublicBucket(file, endpoint, publicBucket);

    privateProvider.extend({
      delete(file: S3File, options?: Record<string, unknown>) {
        return isPublic(file) ? publicProvider.delete(file, options) : privateDelete(file, options);
      },
      async replace(newFile: S3File, oldFile: S3File, options?: Record<string, unknown>) {
        if (!isPublic(oldFile)) return privateReplace(newFile, oldFile, options);
        await privateProvider.upload(newFile, options);
        await publicProvider.delete(oldFile);
      },
      async replaceStream(newFile: S3File, oldFile: S3File, options?: Record<string, unknown>) {
        if (!isPublic(oldFile)) return privateReplaceStream(newFile, oldFile, options);
        await privateProvider.uploadStream(newFile, options);
        await publicProvider.delete(oldFile);
      },
    });
  },
};
