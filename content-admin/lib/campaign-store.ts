import "server-only";
import { randomUUID } from "node:crypto";
import { getContentDocument, listContentDocuments, isContentDatabaseConfigured, saveCampaignDocument } from "./content-db";
import { resolveContentSubdir } from "./content-path";
import { readContentFile, joinContentPath, mkdirContentDir, writeContentFileAtomically, withContentFileLock } from "./fs-path";
import fs from "node:fs/promises";
import { contentRevision, ContentConflictError } from "./content-revision";
import { assertContentWritesAvailable } from "./content-write-guard";
import { prpCampaign, validateCampaign } from "./campaign";
const dir = () => resolveContentSubdir("campaigns");
const validId = (id: string) => /^[a-z0-9-]{1,90}$/.test(id);
export async function readCampaign(id: string) {
  if (!validId(id)) return null;
  const doc = await getContentDocument("campaigns", "", id, "sv");
  if (doc) return { id, data: validateCampaign(doc.data), revision: doc.revision };
  try { const data = validateCampaign(JSON.parse(await readContentFile(joinContentPath(dir(), `${id}.json`)))); return { id, data, revision: contentRevision(data) }; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  return id === "prp" ? { id, data: structuredClone(prpCampaign), revision: contentRevision(prpCampaign) } : null;
}
export async function listCampaigns() {
  const ids = new Set(["prp", ...(await listContentDocuments("campaigns")).map(x => x.slug)]);
  try { (await fs.readdir(dir())).filter(x => /^[a-z0-9-]+\.json$/.test(x)).forEach(x => ids.add(x.slice(0,-5))); } catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; }
  return (await Promise.all([...ids].map(readCampaign))).filter(x => x !== null);
}
export async function saveCampaign(id: string, input: unknown, expected: string) {
  assertContentWritesAvailable();
  if (!validId(id)) throw new Error("Ogiltig kampanj");
  const data = validateCampaign(input, true);
  return withContentFileLock(`campaign:${id}`, async () => {
    const current = await readCampaign(id);
    if ((current?.revision ?? "new") !== expected) throw new ContentConflictError();
    const revision = contentRevision(data);
    if (isContentDatabaseConfigured()) {
      await saveCampaignDocument(id, data as unknown as Record<string, unknown>, revision, expected);
    } else {
      await mkdirContentDir(dir());
      await writeContentFileAtomically(joinContentPath(dir(), `${id}.json`), JSON.stringify(data));
    }
    return { id, data, revision };
  });
}
export async function createCampaign(title: string, sourceId = "prp") {
  const source = await readCampaign(sourceId);
  if (!source) throw new Error("Mallen finns inte");
  return saveCampaign(randomUUID(), { ...source.data, title, published: false, offerConfirmed: false, expiresAt: "" }, "new");
}
