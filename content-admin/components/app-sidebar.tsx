"use client";

import Image from "next/image";
import Link from "next/link";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  FileText,
  GraduationCap,
  LogOut,
  Scale,
  Megaphone,
  Inbox,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import {
  ADMIN_BLOGG,
  ADMIN_LEGAL,
  ADMIN_TREATMENTS,
  ADMIN_UTBILDNING,
} from "@/lib/admin-routes";
import { vivaciLogoForDarkBgAdminUrl } from "@/lib/site-image-url";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const PREVIEW_SITE_URL = "/";

const WORKSPACES = [
  { key: "inbox", href: "/admin/inkorg", label: "Inkorg", icon: Inbox },
  { key: "campaigns", href: "/admin/kampanjer", label: "Kampanjer", icon: Megaphone },
  {
    key: "treatments",
    href: ADMIN_TREATMENTS,
    label: "Behandlingar",
    icon: FileText,
  },
  {
    key: "utbildning",
    href: ADMIN_UTBILDNING,
    label: "Utbildning",
    icon: GraduationCap,
  },
  {
    key: "blogg",
    href: ADMIN_BLOGG,
    label: "Blogg",
    icon: BookOpen,
  },
  {
    key: "juridik",
    href: ADMIN_LEGAL,
    label: "Juridik",
    icon: Scale,
  },
] as const;

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();

  return (
    <Sidebar variant="sidebar" collapsible="offcanvas" {...props}>
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="h-14"
              render={<Link href={ADMIN_TREATMENTS} aria-label="Vivaci innehållsadmin" />}
            >
              <Image
                src={vivaciLogoForDarkBgAdminUrl()}
                alt="Vivaci Klinik"
                width={384}
                height={145}
                className="h-9 w-auto object-contain object-left"
                priority
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Innehåll</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {WORKSPACES.map((ws) => {
                const active = pathname.startsWith(ws.href);
                const Icon = ws.icon;
                return (
                  <SidebarMenuItem key={ws.key}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={ws.label}
                      className="h-9 px-2.5 text-sidebar-foreground/75 data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground"
                      render={<Link href={ws.href} />}
                    >
                      <Icon aria-hidden />
                      <span>{ws.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={
                <a href={PREVIEW_SITE_URL} target="_blank" rel="noreferrer" />
              }
            >
              <ExternalLink className="size-4" aria-hidden />
              <span>Visa webbplats</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarSeparator className="mx-0" />
        <div className="flex min-w-0 items-center gap-2 px-2 py-1.5">
          <Avatar size="sm">
            <AvatarFallback className="bg-sidebar-primary text-[0.65rem] font-semibold text-sidebar-primary-foreground">
              VA
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium">Vivaci Admin</p>
            <p className="truncate text-xs text-sidebar-foreground/50">Inloggad</p>
          </div>
          <form action={logoutAction} className="shrink-0">
            <Button
                type="submit"
                variant="ghost"
                size="icon-sm"
                className="text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                aria-label="Logga ut"
                title="Logga ut"
              >
              <LogOut aria-hidden />
              <span className="sr-only">Logga ut</span>
            </Button>
          </form>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
