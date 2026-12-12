import assert from "node:assert/strict";
import test from "node:test";
import {
  UploadTooLargeError,
  hasImageSignature,
  imageUploadExtension,
  publicObjectUrl,
  readBoundedRequestBody,
} from "../lib/image-upload.ts";

test("rejects active and unsupported upload extensions", () => {
  assert.equal(imageUploadExtension("payload.svg"), null);
  assert.equal(imageUploadExtension("payload.html"), null);
});

test("builds a safe public object URL", () => {
  assert.equal(
    publicObjectUrl("https://storage.example/", "vivaci-uploads", "uploads/Före bild.webp"),
    "https://storage.example/vivaci-uploads/uploads/F%C3%B6re%20bild.webp"
  );
});

test("checks that file bytes match the extension", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(hasImageSignature(".png", png), true);
  assert.equal(hasImageSignature(".jpg", png), false);
});

test("stops reading an oversized request body", async () => {
  const request = new Request("http://localhost/upload", {
    method: "POST",
    body: new Uint8Array([1, 2, 3, 4]),
  });
  await assert.rejects(() => readBoundedRequestBody(request, 3), UploadTooLargeError);
});
