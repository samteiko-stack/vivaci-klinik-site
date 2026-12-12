"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ADMIN_BLOGG, ADMIN_LEGAL, ADMIN_UTBILDNING } from "@/lib/admin-routes";

type Kind = "utbildning" | "nyheter" | "legal";

type SimpleContentContextValue = {
  kind: Kind | null;
  slug: string | null;
  loading: boolean;
  saving: boolean;
  dirty: boolean;
  doc: Record<string, unknown> | null;
  pageTitle: string;
  pagePath: string;
  setDoc: React.Dispatch<React.SetStateAction<Record<string, unknown> | null>>;
  save: () => Promise<void>;
};

const SimpleContentContext = createContext<SimpleContentContextValue | null>(null);

export function useSimpleContent() {
  return useContext(SimpleContentContext);
}

function resolveWorkspace(pathname: string): { kind: Kind; apiBase: string } | null {
  if (pathname.startsWith(ADMIN_UTBILDNING)) {
    return { kind: "utbildning", apiBase: "/api/utbildning" };
  }
  if (pathname.startsWith(ADMIN_BLOGG)) {
    return { kind: "nyheter", apiBase: "/api/nyheter" };
  }
  if (pathname.startsWith(ADMIN_LEGAL)) {
    return { kind: "legal", apiBase: "/api/legal" };
  }
  return null;
}

export function SimpleContentProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspace = resolveWorkspace(pathname);
  const slug = workspace ? searchParams.get("slug") : null;

  const [doc, setDoc] = useState<Record<string, unknown> | null>(null);
  const [saved, setSaved] = useState<Record<string, unknown> | null>(null);
  const [revision, setRevision] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const apiBase = workspace?.apiBase ?? "";
  const kind = workspace?.kind ?? null;

  useEffect(() => {
    if (!kind || !apiBase || !slug) {
      setDoc(null);
      setSaved(null);
      setRevision("");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetch(`${apiBase}/${encodeURIComponent(slug)}`, {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return {
          payload: (await res.json()) as {
            slug: string;
            data: Record<string, unknown>;
          },
          revision: res.headers.get("etag") ?? "",
        };
      })
      .then(({ payload, revision: loadedRevision }) => {
        if (controller.signal.aborted) return;
        const data = payload.data;
        setRevision(loadedRevision);
        setDoc(data);
        setSaved(structuredClone(data));
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          toast.error(error instanceof Error ? error.message : "Kunde inte ladda sidan.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [apiBase, kind, slug]);

  const dirty = useMemo(() => {
    if (!doc || !saved) return false;
    return JSON.stringify(doc) !== JSON.stringify(saved);
  }, [doc, saved]);

  const pageTitle = useMemo(() => {
    if (!doc || !slug) return "";
    if (typeof doc.title === "string" && doc.title) return doc.title;
    if (slug === "index") return "Utbildningsöversikt";
    if (slug === "listing") return "Bloggöversikt";
    return slug.replace(/-/g, " ");
  }, [doc, slug]);

  const pagePath = useMemo(() => {
    if (!doc || !slug || !kind) return "/";
    if (typeof doc.path === "string" && doc.path.startsWith("/")) return doc.path;
    if (kind === "utbildning") {
      return slug === "index" ? "/utbildning" : `/utbildning/${slug}`;
    }
    if (kind === "legal") {
      const paths: Record<string, string> = {
        integritetspolicy: "/integritetspolicy",
        kopvillkor: "/villkor",
        avbokning: "/avbokning",
        cookies: "/cookies",
      };
      return paths[slug] ?? `/legal/${slug}`;
    }
    return slug === "listing" ? "/blogg" : `/nyheter/${slug}`;
  }, [doc, kind, slug]);

  const save = useCallback(async () => {
    if (!slug || !doc || !apiBase) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/${encodeURIComponent(slug)}`, {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(revision ? { "If-Match": revision } : {}),
        },
        body: JSON.stringify(doc),
      });
      if (res.status === 409) throw new Error("Sidan ändrades i en annan flik. Ladda om sidan.");
      if (!res.ok) throw new Error(String(res.status));
      setRevision(res.headers.get("etag") ?? revision);
      setSaved(structuredClone(doc));
      toast.success("Sparat.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kunde inte spara.");
    } finally {
      setSaving(false);
    }
  }, [apiBase, doc, revision, slug]);

  const value = useMemo<SimpleContentContextValue>(
    () => ({
      kind,
      slug,
      loading,
      saving,
      dirty,
      doc,
      pageTitle,
      pagePath,
      setDoc,
      save,
    }),
    [kind, slug, loading, saving, dirty, doc, pageTitle, pagePath, save]
  );

  return (
    <SimpleContentContext.Provider value={value}>{children}</SimpleContentContext.Provider>
  );
}
