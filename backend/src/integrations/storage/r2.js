import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Server-side integration only. Pass keys already generated and authorized by the asset service.
export function createR2Storage(config = process.env) {
  const endpoint = config.R2_ENDPOINT;
  const bucket = config.R2_BUCKET;
  const accessKeyId = config.R2_ACCESS_KEY_ID;
  const secretAccessKey = config.R2_SECRET_ACCESS_KEY;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('R2 storage configuration is incomplete');
  }

  const url = new URL(endpoint);
  if (url.protocol !== 'https:') {
    throw new Error('R2 endpoint must use HTTPS');
  }

  const client = new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED'
  });

  function validateKey(key) {
    if (typeof key !== 'string' || !key || key.startsWith('/')) {
      throw new Error('Invalid storage object key');
    }
    if (key.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error('Invalid storage object key');
    }
  }

  return {
    async createUploadUrl(key, contentType) {
      validateKey(key);
      if (!contentType) throw new Error('Content type is required');
      const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType });
      return getSignedUrl(client, command, { expiresIn: 900 });
    },

    async createDownloadUrl(key) {
      validateKey(key);
      const command = new GetObjectCommand({ Bucket: bucket, Key: key });
      return getSignedUrl(client, command, { expiresIn: 900 });
    }
  };
}
