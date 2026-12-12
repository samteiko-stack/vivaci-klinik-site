export class ContentStorageUnavailableError extends Error {
  readonly status = 503;

  constructor() {
    super(
      "Production editing is disabled until durable content storage is configured."
    );
    this.name = "ContentStorageUnavailableError";
  }
}

export function assertContentWritesAvailable(): void {
  if (process.env.VERCEL === "1" && !process.env.DATABASE_URL) {
    throw new ContentStorageUnavailableError();
  }
}

export function contentWriteErrorStatus(error: unknown, fallback = 400): number {
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    return error.status;
  }
  return fallback;
}
