import "server-only";

import { ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { publicObjectUrl } from "./image-upload";

const BUCKET = "vivaci-uploads";

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_REGION &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
  );
}

function client(): S3Client {
  if (!isObjectStorageConfigured()) throw new Error("Neon Object Storage is not configured");
  return new S3Client({
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
}

function objectUrl(key: string): string {
  return publicObjectUrl(process.env.AWS_ENDPOINT_URL_S3!, BUCKET, key);
}

export async function uploadStoredImage(
  key: string,
  body: Uint8Array,
  contentType: string
): Promise<string> {
  await client().send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );
  return objectUrl(key);
}

export async function listStoredImages(): Promise<Array<{ path: string; name: string }>> {
  if (!isObjectStorageConfigured()) return [];
  const response = await client().send(
    new ListObjectsV2Command({ Bucket: BUCKET, Prefix: "uploads/", MaxKeys: 1000 })
  );
  return (response.Contents ?? []).flatMap((object) => {
    const key = object.Key;
    if (!key || key.endsWith("/")) return [];
    return [{ path: objectUrl(key), name: key.split("/").at(-1) ?? key }];
  });
}
