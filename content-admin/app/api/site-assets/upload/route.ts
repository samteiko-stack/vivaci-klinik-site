import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { assertContentWritesAvailable, contentWriteErrorStatus } from "@/lib/content-write-guard";
import {
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_REQUEST_BYTES,
  UploadTooLargeError,
  hasImageSignature,
  imageUploadExtension,
  readBoundedRequestBody,
} from "@/lib/image-upload";
import { SITE_PUBLIC_ROOT, assertInsideSitePublic } from "@/lib/site-public";
import { isObjectStorageConfigured, uploadStoredImage } from "@/lib/object-storage";

const UPLOAD_DIR = path.join(SITE_PUBLIC_ROOT, "images", "uploads");
const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

function sanitizeBaseName(name: string): string {
  const base = path.basename(name, path.extname(name));
  return base
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "upload";
}

export async function POST(req: Request) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const storageConfigured = isObjectStorageConfigured();
  try {
    assertContentWritesAvailable();
    if (process.env.NODE_ENV !== "development" && !storageConfigured) {
      console.error("Neon Object Storage configuration missing", {
        endpoint: Boolean(process.env.AWS_ENDPOINT_URL_S3),
        region: Boolean(process.env.AWS_REGION),
        accessKeyId: Boolean(process.env.AWS_ACCESS_KEY_ID),
        secretAccessKey: Boolean(process.env.AWS_SECRET_ACCESS_KEY),
      });
      throw new Error("Neon Object Storage is not configured");
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload unavailable" },
      { status: contentWriteErrorStatus(error, 503) }
    );
  }

  const contentLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_REQUEST_BYTES) {
    return NextResponse.json({ error: "Image is too large" }, { status: 413 });
  }

  let form: FormData;
  try {
    const rawBody = await readBoundedRequestBody(req);
    const requestBody = new ArrayBuffer(rawBody.byteLength);
    new Uint8Array(requestBody).set(rawBody);
    form = await new Request(req.url, {
      method: "POST",
      headers: req.headers,
      body: requestBody,
    }).formData();
  } catch (error) {
    if (error instanceof UploadTooLargeError) {
      return NextResponse.json({ error: "Image is too large" }, { status: 413 });
    }
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file required" }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Image must be between 1 byte and 10 MB" }, { status: 413 });
  }

  const origName = file.name || "upload.jpg";
  const ext = imageUploadExtension(origName);
  if (!ext) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }

  const base = sanitizeBaseName(origName);
  const fileName = `${base}-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  const abs = path.join(UPLOAD_DIR, fileName);
  assertInsideSitePublic(abs);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasImageSignature(ext, bytes)) {
    return NextResponse.json({ error: "File content does not match its image type" }, { status: 400 });
  }

  const buf = Buffer.from(bytes);
  if (storageConfigured) {
    try {
      const path = await uploadStoredImage(`uploads/${fileName}`, buf, MIME[ext]!);
      return NextResponse.json({ path });
    } catch (error) {
      console.error("Neon Object Storage upload failed", {
        name: error instanceof Error ? error.name : "UnknownError",
        message: error instanceof Error ? error.message : "Unknown storage error",
        status:
          error && typeof error === "object" && "$metadata" in error
            ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
            : undefined,
      });
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
  }

  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(abs, buf, { flag: "wx" });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }

  const webPath = `/images/uploads/${fileName}`;
  return NextResponse.json({ path: webPath });
}
