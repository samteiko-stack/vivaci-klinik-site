import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { hasAdminSession } from "@/lib/admin-auth";
import { readSimpleContent } from "@/lib/simple-json-store";
import { ApplicationError, validateCourseApplication } from "@/lib/course-application-validation";
import { listCourseApplications, saveCourseApplication } from "@/lib/course-application-store";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
// shortcut: per-instance burst limit; use host-level rate limits for multi-instance traffic.
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "JSON required" }, { status: 415, headers });
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
    const key = createHash("sha256").update(ip).digest("hex");
    const now = Date.now();
    for (const [id, value] of attempts) if (value.until < now) attempts.delete(id);
    const limit = attempts.get(key) || { count: 0, until: now + 60_000 };
    if (++limit.count > 10) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { ...headers, "Retry-After": "60" } });
    attempts.set(key, limit);
    if (Number(request.headers.get("content-length")) > 16000) throw new ApplicationError("Application is too large", 413);
    const reader = request.body?.getReader();
    if (!reader) throw new ApplicationError("Missing application");
    let raw = "", bytes = 0;
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16000) { await reader.cancel(); throw new ApplicationError("Application is too large", 413); }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    let input: Record<string, unknown>;
    try { input = JSON.parse(raw); } catch { throw new ApplicationError("Invalid JSON"); }
    if (!input || typeof input !== "object" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(input.courseSlug))) throw new ApplicationError("Invalid course");
    let course: Record<string, unknown>;
    try { course = await readSimpleContent("utbildning", String(input.courseSlug)); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new ApplicationError("Course not found", 404); throw error; }
    const application = validateCourseApplication(input, course);
    await saveCourseApplication(application);
    return NextResponse.json({ ok: true, id: application.id }, { status: 201, headers });
  } catch (error) {
    if (error instanceof ApplicationError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    console.error("Course application storage unavailable");
    return NextResponse.json({ error: "Application could not be saved. Please try again." }, { status: 503, headers });
  }
}
export async function GET(request: Request) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  const slug = new URL(request.url).searchParams.get("course") || undefined;
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return NextResponse.json({ error: "Invalid course" }, { status: 400, headers });
  try { return NextResponse.json({ applications: await listCourseApplications(slug) }, { headers }); }
  catch { return NextResponse.json({ error: "Kunde inte hämta anmälningar." }, { status: 503, headers }); }
}
