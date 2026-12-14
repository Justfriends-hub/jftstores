import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { LayoutDashboard, Users, Store, ShoppingCart, BarChart3, ArrowLeft, Megaphone, MessageSquare, ShieldCheck, Truck } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { adminGetAttentionCounts } from "@/lib/chat.functions";
import { UnreadBadge } from "@/components/unread-badge";

const items = [
  { title: "Overview", url: "/admin", icon: LayoutDashboard, exact: true },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Stores", url: "/admin/stores", icon: Store },
  { title: "Orders", url: "/admin/orders", icon: ShoppingCart },
  { title: "Conversations", url: "/admin/conversations", icon: MessageSquare },
  { title: "Reports", url: "/admin/reports", icon: ShieldCheck },
  { title: "Logistics", url: "/admin/logistics", icon: Truck },
  { title: "Broadcasts", url: "/admin/broadcasts", icon: Megaphone },
  { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
];

function AdminSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (url: string, exact?: boolean) =>
    exact ? pathname === url : pathname === url || pathname.startsWith(url + "/");

  const getAttention = useServerFn(adminGetAttentionCounts);
  const [flagged, setFlagged] = useState(0);
  const refresh = useCallback(async () => {
    try { const d = await getAttention(); setFlagged(d.flagged ?? 0); } catch { /* ignore */ }
  }, [getAttention]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const ch = supabase
      .channel(`admin-attention-${Math.random().toString(36).slice(2)}`)

      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversations" }, () => { void refresh(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "conversations" }, () => { void refresh(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [refresh]);

  return (
    <Sidebar
      collapsible="icon"
      className="ankara-pattern border-r-0 text-white [&_[data-sidebar=sidebar]]:bg-transparent"
      style={{ "--sidebar": "var(--brand-green-deep)", "--sidebar-foreground": "#fff", "--sidebar-accent": "oklch(1 0 0 / 0.12)", "--sidebar-accent-foreground": "#fff", "--sidebar-border": "oklch(1 0 0 / 0.15)" } as React.CSSProperties}
    >
      <SidebarHeader>
        <div className="px-2 py-3">
          <div className="font-serif text-lg leading-none">JFT <span className="text-[var(--brand-orange)]">Stores</span></div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/70">Admin panel</div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((it) => (
                <SidebarMenuItem key={it.url}>
                  <SidebarMenuButton asChild isActive={isActive(it.url, it.exact)} tooltip={it.title} className="rounded-full font-medium text-white/85 hover:bg-white/10 hover:text-white data-[active=true]:bg-[var(--brand-orange)] data-[active=true]:font-bold data-[active=true]:text-white">
                    <Link to={it.url}>
                      <it.icon className="h-4 w-4" />
                      <span>{it.title}</span>
                      {it.url === "/admin/conversations" && <UnreadBadge count={flagged} className="ml-auto" />}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Back to site" className="rounded-full font-medium text-white/85 hover:bg-white/10 hover:text-white">
                  <Link to="/">
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to site</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[oklch(0.97_0.015_85)]">
        <AdminSidebar />
        <div className="flex flex-1 flex-col">
          <header className="flex h-14 items-center gap-2 border-b border-border bg-card px-3 shadow-sm">
            <SidebarTrigger className="rounded-full hover:bg-muted" />
            <span className="font-serif text-base text-[var(--brand-green-deep)]">Admin <em className="text-[var(--brand-orange)]">panel</em></span>
            <span className="ml-auto inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[oklch(0.95_0.03_150)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-green-deep)]">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Active &amp; Live
            </span>
          </header>
          <main className="flex-1 overflow-x-auto p-4 sm:p-6">{children ?? <Outlet />}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
