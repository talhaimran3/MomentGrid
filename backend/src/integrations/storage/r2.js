import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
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
    async put(key, body, contentType, length = body.length) {
      validateKey(key);
      return client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, ContentLength: length }));
    },
    async get(key) {
      validateKey(key);
      return client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    },
    async remove(key) {
      validateKey(key);
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    async head(key) {
      validateKey(key);
      try { return await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key })); }
      catch (error) { if (error.$metadata?.httpStatusCode === 404) return null; throw error; }
    },
    async createUploadUrl(key, contentType, sizeBytes) {
      validateKey(key);
      if (!contentType) throw new Error('Content type is required');
      const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType,
        ...(sizeBytes ? { ContentLength: sizeBytes, IfNoneMatch: '*' } : {}) });
      const signableHeaders = new Set(['content-type', 'content-length', 'if-none-match']);
      const url = await getSignedUrl(client, command, { expiresIn: 900, signableHeaders });
      if (sizeBytes) {
        const signed = new URL(url).searchParams.get('X-Amz-SignedHeaders')?.split(';') || [];
        if (!['content-type', 'content-length', 'if-none-match'].every(header => signed.includes(header))) {
          throw new Error('Upload signature does not constrain media.');
        }
      }
      return url;
    },

    async createDownloadUrl(key, filename) {
      validateKey(key);
      const command = new GetObjectCommand({ Bucket: bucket, Key: key, ...(filename ? { ResponseContentDisposition: 'attachment; filename="' + filename + '"' } : {}) });
      return getSignedUrl(client, command, { expiresIn: 900 });
    }
  };
}
