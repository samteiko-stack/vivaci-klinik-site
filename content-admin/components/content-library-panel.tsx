"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Files, X } from "lucide-react";
import { CreateContentLibraryButton } from "@/components/create-content-ui";
import { SidebarPagePicker } from "@/components/sidebar-page-picker";
import { TreatmentPagePickerCommand } from "@/components/TreatmentPagePicker";
import { useTreatmentPages } from "@/components/treatment-pages-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ADMIN_BLOGG,
  ADMIN_LEGAL,
  ADMIN_TREATMENTS,
  ADMIN_UTBILDNING,
} from "@/lib/admin-routes";
import type { SimpleContentMeta } from "@/lib/simple-json-store-types";

type Props = {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
};

type LibraryContentsProps = {
  label: string;
  count: number;
  onClose?: () => void;
  children: React.ReactNode;
};

function LibraryContents({ label, count, onClose, children }: LibraryContentsProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4">
        <div className="min-w-0">
          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Sidbibliotek
          </p>
          <h2 className="truncate text-sm font-semibold">{label}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge variant="secondary" className="tabular-nums">
            {count}
          </Badge>
          {onClose ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Stäng sidbibliotek"
            >
              <X aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>
      <div className="shrink-0 border-b p-3">
        <CreateContentLibraryButton />
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-2">{children}</div>
    </div>
  );
}

export function ContentLibraryPanel({ mobileOpen, onMobileOpenChange }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const treatments = useTreatmentPages();
  const onTreatments = pathname.startsWith(ADMIN_TREATMENTS);
  const onUtbildning = pathname.startsWith(ADMIN_UTBILDNING);
  const onBlogg = pathname.startsWith(ADMIN_BLOGG);
  const onLegal = pathname.startsWith(ADMIN_LEGAL);
  const [simplePages, setSimplePages] = React.useState<SimpleContentMeta[]>([]);
  const [simpleQuery, setSimpleQuery] = React.useState("");

  const simpleListApi = onUtbildning
    ? "/api/utbildning"
    : onBlogg
      ? "/api/nyheter"
      : onLegal
        ? "/api/legal"
        : null;
  const simpleRoute = onUtbildning
    ? ADMIN_UTBILDNING
    : onBlogg
      ? ADMIN_BLOGG
      : onLegal
        ? ADMIN_LEGAL
        : null;
  const label = onUtbildning
    ? "Utbildning"
    : onBlogg
      ? "Blogg"
      : onLegal
        ? "Juridik"
        : "Behandlingssidor";
  const activeSlug = searchParams.get("slug") ?? "";

  const refreshSimpleList = React.useCallback(() => {
    if (!simpleListApi) return;
    fetch(simpleListApi, { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { pages: SimpleContentMeta[] }) => {
        setSimplePages(data.pages ?? []);
      })
      .catch(() => setSimplePages([]));
  }, [simpleListApi]);

  React.useEffect(() => {
    if (!simpleListApi) {
      setSimplePages([]);
      return;
    }
    refreshSimpleList();
  }, [simpleListApi, refreshSimpleList]);

  React.useEffect(() => {
    const onPagesChanged = () => refreshSimpleList();
    window.addEventListener("vivaci:admin-pages-changed", onPagesChanged);
    return () =>
      window.removeEventListener("vivaci:admin-pages-changed", onPagesChanged);
  }, [refreshSimpleList]);

  const simplePickerPages = React.useMemo(
    () =>
      simplePages.map((page) => ({
        id: page.slug,
        title: page.title,
        group: page.group,
      })),
    [simplePages]
  );

  const count = onTreatments ? treatments.pages.length : simplePages.length;

  const picker = onTreatments ? (
    <TreatmentPagePickerCommand
      pages={treatments.filteredPages}
      query={treatments.query}
      onQueryChange={treatments.setQuery}
      activePageId={treatments.activePageId}
      onSelect={(id) => {
        treatments.requestPageSelect(id);
        onMobileOpenChange(false);
      }}
      surface="panel"
      className="min-h-0 flex-1"
    />
  ) : simpleRoute ? (
    <SidebarPagePicker
      pages={simplePickerPages}
      query={simpleQuery}
      onQueryChange={setSimpleQuery}
      activeId={activeSlug}
      onSelect={(slug) => {
        router.push(`${simpleRoute}?slug=${encodeURIComponent(slug)}`);
        onMobileOpenChange(false);
      }}
      searchPlaceholder={onLegal ? "Sök juridisk sida…" : "Sök efter sida…"}
      emptyLabel="Ingen sida matchar."
      surface="panel"
      className="min-h-0 flex-1"
    />
  ) : (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-muted-foreground">
      <Files className="size-5" aria-hidden />
      <p>Välj ett innehållsområde i huvudmenyn.</p>
    </div>
  );

  return (
    <>
      <aside className="hidden h-svh w-72 shrink-0 border-r bg-background lg:block">
        <LibraryContents label={label} count={count}>{picker}</LibraryContents>
      </aside>
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[min(22rem,calc(100vw-2rem))]! max-w-none! p-0"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidbibliotek — {label}</SheetTitle>
            <SheetDescription>Sök, välj eller skapa en sida.</SheetDescription>
          </SheetHeader>
          <LibraryContents
            label={label}
            count={count}
            onClose={() => onMobileOpenChange(false)}
          >
            {picker}
          </LibraryContents>
        </SheetContent>
      </Sheet>
    </>
  );
}
