import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * Evidence storage adapter.
 *
 * Default: local disk under `storage/evidence` (works on a VPS with a
 * persistent filesystem). Set `EVIDENCE_STORAGE=s3` to use any S3-compatible
 * object store (AWS S3, Cloudflare R2, MinIO, Google Cloud Storage interop).
 *
 * The AWS SDK is imported lazily so local deployments do not pay its startup
 * cost and tests never need network credentials.
 */
const EVIDENCE_DIR = path.resolve(process.cwd(), "storage", "evidence");

function isObjectStorageEnabled(): boolean {
  return (process.env.EVIDENCE_STORAGE ?? "local").toLowerCase() === "s3";
}

function requireBucket(): string {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) {
    throw new Error("S3_BUCKET is required when EVIDENCE_STORAGE=s3.");
  }
  return bucket;
}

function objectKeyFor(storedName: string): string {
  const safeName = path.basename(storedName);
  const prefix = (process.env.S3_KEY_PREFIX ?? "").replace(/^\/+|\/+$/g, "");
  return prefix ? `${prefix}/${safeName}` : safeName;
}

let s3ClientPromise: Promise<import("@aws-sdk/client-s3").S3Client> | null = null;

async function getS3Client(): Promise<import("@aws-sdk/client-s3").S3Client> {
  if (!s3ClientPromise) {
    s3ClientPromise = import("@aws-sdk/client-s3").then(({ S3Client }) => {
      const accessKeyId = process.env.S3_ACCESS_KEY_ID;
      const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

      return new S3Client({
        region: process.env.S3_REGION || "auto",
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
        ...(accessKeyId && secretAccessKey
          ? { credentials: { accessKeyId, secretAccessKey } }
          : {}),
      });
    });
  }
  return s3ClientPromise;
}

/** Server-generated name; never derived from user input. */
export function newEvidenceStoredName(extension: string): string {
  return `${crypto.randomUUID()}.${extension}`;
}

export async function storeEvidence(params: {
  storedName: string;
  bytes: Buffer;
  mimeType: string;
}): Promise<void> {
  if (!isObjectStorageEnabled()) {
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.resolve(EVIDENCE_DIR, params.storedName), params.bytes);
    return;
  }

  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  const client = await getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: requireBucket(),
      Key: objectKeyFor(params.storedName),
      Body: params.bytes,
      ContentType: params.mimeType,
      ContentLength: params.bytes.byteLength,
    })
  );
}

export async function readEvidence(storedName: string): Promise<Buffer | null> {
  if (!isObjectStorageEnabled()) {
    try {
      const safeName = path.basename(storedName);
      const filePath = path.resolve(EVIDENCE_DIR, safeName);
      if (!filePath.startsWith(EVIDENCE_DIR)) return null;
      return await fs.readFile(filePath);
    } catch {
      return null;
    }
  }

  try {
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await getS3Client();
    const response = await client.send(
      new GetObjectCommand({
        Bucket: requireBucket(),
        Key: objectKeyFor(storedName),
      })
    );
    if (!response.Body) return null;
    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  } catch (error) {
    console.error("[EVIDENCE_STORAGE_READ_FAILURE]", error);
    return null;
  }
}
