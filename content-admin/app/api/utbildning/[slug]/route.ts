import { after, NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { contentWriteErrorStatus } from "@/lib/content-write-guard";
import {
  readSimpleContentWithRevision,
  writeSimpleContent,
} from "@/lib/simple-json-store";
import { syncEnglishTranslation } from "@/lib/content-translation";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await params;
  try {
    const { data, revision } = await readSimpleContentWithRevision("utbildning", slug);
    return NextResponse.json({ slug, data }, { headers: { ETag: revision } });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}

export async function PUT(req: Request, { params }: Params) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  try {
    const revision = await writeSimpleContent(
      "utbildning",
      slug,
      body as Record<string, unknown>,
      req.headers.get("if-match")
    );
    after(() =>
      syncEnglishTranslation("utbildning", "", slug, body as Record<string, unknown>, revision)
    );
    return NextResponse.json({ ok: true }, { headers: { ETag: revision } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Save failed" },
      { status: contentWriteErrorStatus(error) }
    );
  }
}
