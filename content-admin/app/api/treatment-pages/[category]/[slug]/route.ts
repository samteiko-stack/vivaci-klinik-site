import { after, NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { contentWriteErrorStatus } from "@/lib/content-write-guard";
import {
  readTreatmentPageWithRevision,
  writeTreatmentPage,
} from "@/lib/treatment-pages-store";
import { syncEnglishTranslation } from "@/lib/content-translation";

type Params = { params: Promise<{ category: string; slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { category, slug } = await params;
  try {
    const { data, revision } = await readTreatmentPageWithRevision(category, slug);
    return NextResponse.json(data, { headers: { ETag: revision } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Not found";
    return NextResponse.json({ error: message }, { status: message.includes("Invalid") ? 400 : 404 });
  }
}

export async function PUT(req: Request, { params }: Params) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { category, slug } = await params;
  try {
    const body = await req.json();
    const revision = await writeTreatmentPage(
      category,
      slug,
      body,
      req.headers.get("if-match")
    );
    after(() =>
      syncEnglishTranslation(
        "treatment-pages",
        category,
        slug,
        body as Record<string, unknown>,
        revision
      )
    );
    return NextResponse.json({ ok: true }, { headers: { ETag: revision } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Save failed";
    return NextResponse.json({ error: message }, { status: contentWriteErrorStatus(e) });
  }
}
