import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { REPO_ROOT } from "./content-path";
import type { CourseApplication } from "./course-application-validation";

let schema: Promise<unknown> | null = null;
async function database() {
  const sql = neon(process.env.DATABASE_URL!);
  schema ??= sql`CREATE TABLE IF NOT EXISTS course_applications (
    id UUID PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), course_slug TEXT NOT NULL, data JSONB NOT NULL
  )`.catch(error => { schema = null; throw error; });
  await schema;
  return sql;
}
function directory() {
  if (process.env.VERCEL === "1") throw new Error("Durable application storage is not configured");
  return path.join(REPO_ROOT, ".vivaci-private", "course-applications");
}

export async function saveCourseApplication(application: CourseApplication): Promise<void> {
  if (process.env.DATABASE_URL) {
    const sql = await database();
    await sql`INSERT INTO course_applications (id, course_slug, data) VALUES (${application.id}, ${application.courseSlug}, ${JSON.stringify(application)}::jsonb) ON CONFLICT (id) DO NOTHING`;
    return;
  }
  const dir = directory();
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  // Write then rename: readers never see an incomplete application, retries reuse its ID.
  const temporary = path.join(dir, `${application.id}.${randomUUID()}.tmp`);
  await fs.writeFile(temporary, JSON.stringify(application), { mode: 0o600 });
  try { await fs.link(temporary, path.join(dir, `${application.id}.json`)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  finally { await fs.rm(temporary, { force: true }); }
}

export async function listCourseApplications(courseSlug?: string): Promise<CourseApplication[]> {
  if (process.env.DATABASE_URL) {
    const sql = await database();
    const rows = courseSlug
      ? await sql`SELECT data FROM course_applications WHERE course_slug = ${courseSlug} ORDER BY created_at DESC LIMIT 100`
      : await sql`SELECT data FROM course_applications ORDER BY created_at DESC LIMIT 100`;
    return rows.map(row => row.data as CourseApplication);
  }
  const dir = directory();
  const files = await fs.readdir(dir).catch((error: NodeJS.ErrnoException) => { if (error.code === "ENOENT") return []; throw error; });
  const applications = await Promise.all(files.filter(file => /^[a-f0-9-]{36}\.json$/i.test(file)).map(async file => JSON.parse(await fs.readFile(path.join(dir, file), "utf8")) as CourseApplication));
  return applications.filter(row => !courseSlug || row.courseSlug === courseSlug).sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,100);
}
