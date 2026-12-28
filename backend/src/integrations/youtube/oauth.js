import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { google } from 'googleapis';

export const YOUTUBE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.upload'
];

export function getGoogleOAuthClient(env = process.env) {
  const required = [
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GOOGLE_REDIRECT_URI'
  ];

  const missing = required.filter(key => !env[key]?.trim());
  if (missing.length > 0) {
    throw new Error('Google OAuth configuration is incomplete.');
  }

  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );
}

function getEncryptionKey(env = process.env) {
  const encoded = env.YOUTUBE_TOKEN_ENCRYPTION_KEY || '';
  const key = Buffer.from(encoded, 'base64');

  if (key.length !== 32) {
    throw new Error('YouTube token encryption key must be a base64-encoded 32-byte key.');
  }

  return key;
}

export function encryptRefreshToken(token, env = process.env) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('A YouTube refresh token is required.');
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(env), iv);
  const ciphertext = Buffer.concat([
    cipher.update(token, 'utf8'),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();

  return [
    'v1',
    iv.toString('base64url'),
    tag.toString('base64url'),
    ciphertext.toString('base64url')
  ].join('.');
}

export function decryptRefreshToken(value, env = process.env) {
  if (typeof value !== 'string') {
    throw new Error('Stored YouTube token is invalid.');
  }

  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Stored YouTube token format is invalid.');
  }

  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');

  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
    throw new Error('Stored YouTube token format is invalid.');
  }

  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(env), iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8');
}
