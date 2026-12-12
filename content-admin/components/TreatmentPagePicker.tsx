"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  sidebarCommandClassName,
  sidebarCommandGroupClassName,
  sidebarCommandItemActiveClassName,
  sidebarCommandInputClassName,
  sidebarCommandListClassName,
  sidebarCommandMutedClassName,
  sidebarCommandScrollHintClassName,
  type PagePickerSurface,
} from "@/lib/sidebar-command-styles";
import { cn } from "@/lib/utils";

export type TreatmentPageMeta = {
  category: string;
  slug: string;
  title: string;
  path: string;
};

const CATEGORY_LABEL: Record<string, string> = {
  behandlingar: "Behandlingar",
  problem: "Problem",
  plastikkirurgi: "Plastikkirurgi",
};

interface PickerCommandProps {
  pages: TreatmentPageMeta[];
  query: string;
  onQueryChange: (value: string) => void;
  activePageId: string;
  onSelect: (pageId: string) => void;
  surface?: PagePickerSurface;
  className?: string;
}

export function TreatmentPagePickerCommand({
  pages,
  query,
  onQueryChange,
  activePageId,
  onSelect,
  surface = "sidebar",
  className,
}: PickerCommandProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const grouped = useMemo(() => {
    const order = ["behandlingar", "problem", "plastikkirurgi"];
    const map = new Map<string, TreatmentPageMeta[]>();
    for (const page of pages) {
      const list = map.get(page.category) ?? [];
      list.push(page);
      map.set(page.category, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.title.localeCompare(b.title, "sv"));
    }
    const keys = [...map.keys()].sort(
      (a, b) => order.indexOf(a) - order.indexOf(b) || a.localeCompare(b, "sv")
    );
    return keys.map((key) => ({
      key,
      label: CATEGORY_LABEL[key] ?? key,
      items: map.get(key) ?? [],
    }));
  }, [pages]);

  const updateScrollHint = useCallback(() => {
    const list = listRef.current;
    setHasMoreBelow(
      Boolean(list && list.scrollTop + list.clientHeight < list.scrollHeight - 8)
    );
  }, []);

  useEffect(() => {
    updateScrollHint();
  }, [pages, query, updateScrollHint]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const activeItem = listRef.current?.querySelector<HTMLElement>(
        '[aria-current="page"]'
      );
      activeItem?.scrollIntoView({ block: "center" });
      updateScrollHint();
    });
    return () => cancelAnimationFrame(frame);
  }, [activePageId, updateScrollHint]);

  return (
    <Command
      shouldFilter={false}
      className={sidebarCommandClassName(className, surface)}
    >
      <CommandInput
        placeholder="Sök efter sida…"
        value={query}
        onValueChange={onQueryChange}
        className={sidebarCommandInputClassName(surface)}
      />
      <CommandList
        ref={listRef}
        aria-label="Behandlingssidor"
        onScroll={updateScrollHint}
        className={sidebarCommandListClassName(surface)}
      >
        <CommandEmpty className={sidebarCommandMutedClassName(surface)}>
          Inga sidor matchar sökningen.
        </CommandEmpty>
        {grouped.map((group) => (
          <CommandGroup
            key={group.key}
            heading={group.label}
            className={sidebarCommandGroupClassName(surface)}
          >
            {group.items.map((page) => {
              const id = `${page.category}/${page.slug}`;
              const active = id === activePageId;
              return (
                <CommandItem
                  key={id}
                  value={id}
                  aria-current={active ? "page" : undefined}
                  onSelect={() => onSelect(id)}
                  className={cn(sidebarCommandItemActiveClassName(active, surface))}
                >
                  <span className="truncate font-medium">{page.title}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
      {hasMoreBelow ? (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-1 bottom-0 flex h-10 items-end justify-center gap-1 bg-gradient-to-t to-transparent pb-1 text-[0.65rem]",
            sidebarCommandScrollHintClassName(surface)
          )}
        >
          <ChevronDown className="size-3" />
          <span>Scrolla för fler</span>
        </div>
      ) : null}
    </Command>
  );
}
