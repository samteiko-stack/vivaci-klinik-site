import { NextResponse } from "next/server";

import { getContentDocument, type ContentKind, type ContentLocale } from "@/lib/content-db";

const SIMPLE_FILE_SLUGS: Record<string, string> = {
  "index.json": "index",
  "listing.json": "listing",
  "page.json": "blogg-layout",
};

function parseContentPath(path: string): { kind: ContentKind; category: string; slug: string } | null {
  const parts = path.split("/").filter(Boolean);
  if (parts[0] !== "content") return null;
  if (parts[1] === "treatment-pages" && parts.length === 4) {
    const slug = parts[3]?.replace(/\.json$/, "");
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    return { kind: "treatment-pages", category: parts[2]!, slug };
  }
  const kind = parts[1] as ContentKind;
  if (!["utbildning", "nyheter", "legal"].includes(kind) || parts.length !== 3) return null;
  const file = parts[2]!;
  const slug = SIMPLE_FILE_SLUGS[file] ?? file.replace(/\.json$/, "");
  if (!file.endsWith(".json") || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return { kind, category: "", slug };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = parseContentPath(url.searchParams.get("path") ?? "");
  const locale = url.searchParams.get("locale") === "en" ? "en" : "sv";
  if (!parsed) return NextResponse.json({ error: "Invalid content path" }, { status: 400 });
  const document = await getContentDocument(
    parsed.kind,
    parsed.category,
    parsed.slug,
    locale as ContentLocale
  );
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(document.data, {
    headers: {
      ETag: document.revision,
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
