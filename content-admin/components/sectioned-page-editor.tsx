"use client";

import { useEffect, useState, type ReactNode } from "react";
import { FilePenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type EditorSectionDef = {
  id: string;
  label: string;
  description?: string;
};

type Props = {
  pageTitle: string;
  pageSubtitle?: string;
  sections: EditorSectionDef[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  hasPage: boolean;
  pageKey?: string;
  renderSection: (sectionId: string) => ReactNode;
};

export function SectionedPageEditor({
  pageTitle,
  pageSubtitle = "Redigera innehållet sektion för sektion. Ändringar publiceras när du sparar.",
  sections,
  loading,
  emptyTitle = "Välj en sida",
  emptyDescription = "Välj en sida i sidofältet för att börja redigera.",
  hasPage,
  pageKey,
  renderSection,
}: Props) {
  const [activeSection, setActiveSection] = useState(sections[0]?.id ?? "");

  const sectionSeed = sections.map((s) => s.id).join("|");
  const firstSectionId = sections[0]?.id ?? "";

  useEffect(() => {
    setActiveSection(firstSectionId);
  }, [firstSectionId, pageKey, sectionSeed]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-muted/35">
      <ScrollArea
        key={`${pageKey ?? "empty"}:${activeSection}`}
        className="min-h-0 flex-1"
      >
        <div className="mr-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6 lg:h-full lg:min-h-0 lg:px-8 lg:py-8">
          {loading ? (
            <div className="space-y-6" aria-label="Laddar sida">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-8 w-72 max-w-full" />
              </div>
              <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <Skeleton className="h-96 rounded-xl" />
                <Skeleton className="h-[36rem] rounded-xl" />
              </div>
            </div>
          ) : !hasPage ? (
            <Card className="mx-auto mt-[10vh] w-full max-w-lg text-center">
              <CardContent className="flex flex-col items-center gap-3 py-10">
                <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                  <FilePenLine className="size-5 text-muted-foreground" aria-hidden />
                </div>
                <div className="space-y-1">
                  <h1 className="text-base font-semibold">{emptyTitle}</h1>
                  <p className="text-sm text-muted-foreground">{emptyDescription}</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-semibold tracking-tight">
                    {pageTitle}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">{pageSubtitle}</p>
                </div>
                <Badge variant="secondary" className="w-fit font-normal tabular-nums">
                  {sections.length} sektioner
                </Badge>
              </div>

              <Tabs
                value={activeSection}
                onValueChange={(v) => v && setActiveSection(v)}
                orientation="vertical"
                className="grid items-start gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:items-stretch"
              >
                <div className="lg:flex lg:min-h-0 lg:flex-col">
                  <div className="mb-4 px-2">
                    <h2 className="text-sm font-semibold">Sektioner</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Välj vad du vill redigera.
                    </p>
                  </div>
                  <Select
                    value={activeSection}
                    onValueChange={(v) => v && setActiveSection(v)}
                  >
                    <SelectTrigger className="w-full lg:hidden">
                      <SelectValue>
                        {sections.find((s) => s.id === activeSection)?.label}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {sections.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="hidden min-h-0 flex-1 overflow-y-auto lg:block">
                    <TabsList variant="line" className="w-full items-stretch gap-1">
                      {sections.map((s) => (
                        <TabsTrigger
                          key={s.id}
                          value={s.id}
                          className="min-h-9 w-full justify-start rounded-md px-2.5 text-left after:hidden hover:bg-background/70 data-active:bg-background! data-active:shadow-sm data-active:ring-1 data-active:ring-foreground/10"
                        >
                          <span className="truncate">{s.label}</span>
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </div>
                </div>

                <div className="min-w-0 lg:min-h-0">
                  {sections.map((s) => (
                    <TabsContent
                      key={s.id}
                      value={s.id}
                      className="min-w-0 lg:h-full lg:min-h-0"
                    >
                      <Card className="gap-0 py-0 lg:h-full lg:min-h-0">
                        <CardHeader className="shrink-0 border-b bg-muted/25 py-4">
                          <CardTitle>{s.label}</CardTitle>
                          <CardDescription>
                            {s.description ?? "Inställningar för den här sektionen."}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="py-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                          {renderSection(s.id)}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  ))}
                </div>
              </Tabs>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
