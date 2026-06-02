import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config.js";

export const s3 = new S3Client({
  region: config.s3.region,
  endpoint: config.s3.endpoint,
  forcePathStyle: config.s3.forcePathStyle,
  credentials: {
    accessKeyId: config.s3.accessKey,
    secretAccessKey: config.s3.secretKey,
  },
});

// Presigned PUT — the browser uploads bytes here directly. The Content-Type
// and Content-Length are baked into the signature so the client cannot upload
// a different/larger object than was authorized at init time.
export async function presignUpload(key: string, contentType: string, contentLength: number) {
  const cmd = new PutObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
  });
  return getSignedUrl(s3, cmd, { expiresIn: config.s3.presignExpires });
}

// Presigned GET — short-lived download URL used by share + own-file download.
export async function presignDownload(key: string, filename: string) {
  const cmd = new GetObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${encodeURIComponent(filename)}"`,
  });
  return getSignedUrl(s3, cmd, { expiresIn: config.s3.presignExpires });
}

// Server-side verification that the object really landed in storage.
export async function objectExists(key: string): Promise<{ exists: boolean; size?: number }> {
  try {
    const head = await s3.send(new HeadObjectCommand({ Bucket: config.s3.bucket, Key: key }));
    return { exists: true, size: head.ContentLength };
  } catch {
    return { exists: false };
  }
}
