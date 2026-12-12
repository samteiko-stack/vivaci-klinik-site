import { createHash } from "node:crypto";

export class ContentConflictError extends Error {
  readonly status = 409;

  constructor() {
    super("Content changed in another tab. Reload before saving again.");
    this.name = "ContentConflictError";
  }
}

export function contentRevision(data: unknown): string {
  const digest = createHash("sha256")
    .update(JSON.stringify(data) ?? "null")
    .digest("hex");
  return `"${digest}"`;
}
