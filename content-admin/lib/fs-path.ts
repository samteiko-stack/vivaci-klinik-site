import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const fileWriteQueues = new Map<string, Promise<void>>();

/** Avoid Turbopack tracing the whole repo when joining runtime directory paths. */
export function joinContentPath(...parts: string[]): string {
  return path.join(/* turbopackIgnore: true */ ...parts);
}

export function resolveContentPath(...parts: string[]): string {
  return path.resolve(/* turbopackIgnore: true */ ...parts);
}

export function contentPathExists(filePath: string): boolean {
  return fs.existsSync(/* turbopackIgnore: true */ filePath);
}

export async function readContentFile(filePath: string): Promise<string> {
  return fsPromises.readFile(/* turbopackIgnore: true */ filePath, "utf8");
}

export async function mkdirContentDir(dirPath: string): Promise<void> {
  await fsPromises.mkdir(/* turbopackIgnore: true */ dirPath, { recursive: true });
}

export async function writeContentFile(filePath: string, data: string): Promise<void> {
  await fsPromises.writeFile(/* turbopackIgnore: true */ filePath, data, "utf8");
}

export async function renameContentFile(from: string, to: string): Promise<void> {
  await fsPromises.rename(/* turbopackIgnore: true */ from, to);
}

export async function writeContentFileAtomically(filePath: string, data: string): Promise<void> {
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await fsPromises.writeFile(/* turbopackIgnore: true */ temporaryPath, data, {
      encoding: "utf8",
      flag: "wx",
    });
    await fsPromises.rename(/* turbopackIgnore: true */ temporaryPath, filePath);
  } finally {
    await fsPromises.rm(/* turbopackIgnore: true */ temporaryPath, { force: true });
  }
}

export async function withContentFileLock<T>(
  filePath: string,
  operation: () => Promise<T>
): Promise<T> {
  const previous = fileWriteQueues.get(filePath) ?? Promise.resolve();
  let release = () => {};
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = previous.then(() => current);
  fileWriteQueues.set(filePath, queued);

  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (fileWriteQueues.get(filePath) === queued) {
      fileWriteQueues.delete(filePath);
    }
  }
}

export function readContentFileSync(filePath: string): string {
  return fs.readFileSync(/* turbopackIgnore: true */ filePath, "utf8");
}

export async function accessContentPath(filePath: string): Promise<void> {
  await fsPromises.access(/* turbopackIgnore: true */ filePath);
}
