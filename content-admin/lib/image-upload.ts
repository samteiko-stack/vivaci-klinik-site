import path from "node:path";

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_REQUEST_BYTES = MAX_IMAGE_UPLOAD_BYTES + 1024 * 1024;

export class UploadTooLargeError extends Error {
  constructor() {
    super("Upload request is too large");
    this.name = "UploadTooLargeError";
  }
}

export function publicObjectUrl(endpoint: string, bucket: string, key: string): string {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `${endpoint.replace(/\/$/, "")}/${encodeURIComponent(bucket)}/${encodedKey}`;
}

const SUPPORTED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end));
}

export function imageUploadExtension(fileName: string): string | null {
  const extension = path.extname(fileName).toLowerCase();
  return SUPPORTED_EXTENSIONS.has(extension) ? extension : null;
}

export function hasImageSignature(extension: string, bytes: Uint8Array): boolean {
  if (extension === ".jpg" || extension === ".jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (extension === ".png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      ascii(bytes, 1, 4) === "PNG" &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (extension === ".gif") {
    const header = ascii(bytes, 0, 6);
    return header === "GIF87a" || header === "GIF89a";
  }
  if (extension === ".webp") {
    return bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP";
  }
  if (extension === ".avif") {
    const brand = ascii(bytes, 8, 12);
    return bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp" && (brand === "avif" || brand === "avis");
  }
  return false;
}

export async function readBoundedRequestBody(
  request: Request,
  limit = MAX_IMAGE_REQUEST_BYTES
): Promise<Uint8Array> {
  if (!request.body) return new Uint8Array();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new UploadTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
