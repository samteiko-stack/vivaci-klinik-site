import { cn } from "@/lib/utils";

export type PagePickerSurface = "sidebar" | "panel";

/** Shared Command styles for page pickers on dark or light surfaces. */
export function sidebarCommandClassName(
  className?: string,
  surface: PagePickerSurface = "sidebar"
) {
  return cn(
    "relative gap-1 rounded-none bg-transparent p-0 shadow-none",
    surface === "sidebar"
      ? "text-sidebar-foreground [&_[data-slot=input-group]]:border-sidebar-border [&_[data-slot=input-group]]:bg-sidebar-accent [&_[data-slot=input-group-addon]]:text-sidebar-foreground/50"
      : "text-foreground [&_[data-slot=input-group]]:mx-0.5 [&_[data-slot=input-group]]:border-input [&_[data-slot=input-group]]:bg-background [&_[data-slot=input-group-addon]]:text-muted-foreground",
    className
  );
}

export function sidebarCommandInputClassName(surface: PagePickerSurface) {
  return surface === "sidebar"
    ? "text-sidebar-foreground placeholder:text-sidebar-foreground/45"
    : "text-foreground placeholder:text-muted-foreground";
}

export function sidebarCommandListClassName(surface: PagePickerSurface) {
  return cn(
    "max-h-none flex-1 overflow-y-auto pb-8 pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:block [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent",
    surface === "sidebar"
      ? "[&::-webkit-scrollbar-thumb]:bg-sidebar-foreground/20"
      : "[&::-webkit-scrollbar-thumb]:bg-foreground/15"
  );
}

export function sidebarCommandItemActiveClassName(
  active: boolean,
  surface: PagePickerSurface
) {
  return cn(
    "cursor-pointer rounded-md px-2.5 py-2.5 transition-colors [&>svg:last-child]:hidden",
    surface === "sidebar"
      ? "text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground data-selected:bg-transparent! data-selected:text-sidebar-foreground/70 data-selected:ring-1 data-selected:ring-sidebar-border"
      : "text-muted-foreground hover:bg-accent/70 hover:text-accent-foreground data-selected:bg-transparent! data-selected:text-muted-foreground data-selected:ring-1 data-selected:ring-border",
    active &&
      (surface === "sidebar"
        ? "bg-sidebar-accent text-sidebar-accent-foreground data-selected:bg-sidebar-accent! data-selected:text-sidebar-accent-foreground"
        : "bg-accent font-medium text-foreground data-selected:bg-accent! data-selected:text-foreground")
  );
}

export function sidebarCommandMutedClassName(surface: PagePickerSurface) {
  return surface === "sidebar"
    ? "text-sidebar-foreground/60"
    : "text-muted-foreground";
}

export function sidebarCommandGroupClassName(surface: PagePickerSurface) {
  return surface === "sidebar"
    ? "text-sidebar-foreground **:[[cmdk-group-heading]]:text-sidebar-foreground/50"
    : "text-foreground **:[[cmdk-group-heading]]:text-muted-foreground";
}

export function sidebarCommandScrollHintClassName(surface: PagePickerSurface) {
  return surface === "sidebar"
    ? "from-sidebar via-sidebar/90 text-sidebar-foreground/55"
    : "from-background via-background/90 text-muted-foreground";
}
