import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from './env.js';

let s3Client = null;

function getS3Client() {
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.s3.region || 'auto',
      endpoint: env.s3.endpoint || undefined,
      credentials: {
        accessKeyId: env.s3.accessKeyId,
        secretAccessKey: env.s3.secretAccessKey,
      },
      forcePathStyle: true,
    });
  }
  return s3Client;
}

function isS3Configured() {
  return (
    env.storageDriver === 's3' &&
    Boolean(env.s3.bucket && env.s3.accessKeyId && env.s3.secretAccessKey)
  );
}

function resolveSafeLocalPath(storageKey) {
  const safeRelative = storageKey.replace(/^\/+/, '').replace(/\.\./g, '');
  const fullPath = path.resolve(env.localStorageDir, safeRelative);
  if (!fullPath.startsWith(path.resolve(env.localStorageDir))) {
    throw new Error('Invalid storage key path');
  }
  return fullPath;
}

export function signLocalBlobUrl({ key, filename, mimeType, download = true }) {
  const exp = Math.floor(Date.now() / 1000) + env.signedUrlExpirySeconds;
  const payload = `${key}|${exp}|${filename || ''}|${download ? '1' : '0'}`;
  const sig = crypto
    .createHmac('sha256', env.localStorageSecret)
    .update(payload)
    .digest('hex');

  const params = new URLSearchParams({
    key,
    exp: String(exp),
    filename: filename || 'document',
    mimeType: mimeType || 'application/octet-stream',
    download: download ? '1' : '0',
    sig,
  });

  // Relative URL works across localhost, Vite proxy, LAN IP on phones, and custom domains
  return `/api/documents/local-blob?${params.toString()}`;
}

export function verifyLocalBlobSignature({ key, exp, filename, download, sig }) {
  const expNum = Number(exp);
  if (!expNum || expNum < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${key}|${exp}|${filename || ''}|${download ? '1' : '0'}`;
  const expected = crypto
    .createHmac('sha256', env.localStorageSecret)
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(String(sig || ''), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function uploadObject({ key, buffer, mimeType }) {
  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return;
  }

  const fullPath = resolveSafeLocalPath(key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
}

export async function getSignedDownloadUrl({ key, filename, mimeType, download = true, baseUrl = '' }) {
  if (isS3Configured()) {
    const client = getS3Client();
    const safeName = (filename || 'document').replace(/["\\/\r\n]/g, '_');
    const disposition = download ? `attachment; filename="${safeName}"` : `inline; filename="${safeName}"`;
    const command = new GetObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
      ResponseContentDisposition: disposition,
      ResponseContentType: mimeType,
    });
    return getSignedUrl(client, command, { expiresIn: env.signedUrlExpirySeconds });
  }

  return signLocalBlobUrl({ key, filename, mimeType, download, baseUrl });
}

export async function readLocalObject(key) {
  const fullPath = resolveSafeLocalPath(key);
  return fs.readFile(fullPath);
}

export async function deleteObject(key) {
  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: env.s3.bucket,
        Key: key,
      })
    );
    return;
  }

  const fullPath = resolveSafeLocalPath(key);
  await fs.unlink(fullPath).catch(() => {});
}
