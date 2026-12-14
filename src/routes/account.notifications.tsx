import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { AccountSubPage, accountHead } from "@/components/account-subpage";
import { AccountSettings } from "@/components/account-settings";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/account/notifications")({
  head: accountHead("Notifications"),
  component: Page,
});

type Notif = {
  id: string; title: string; body: string | null;
  url: string | null; is_read: boolean; created_at: string;
};

function Page() {
  const { user, hasStore } = useAuth();
  const [notifs, setNotifs] = useState<Notif[] | null>(null);

  useEffect(() => {
    if (!user) return;
    void supabase.from("notifications")
      .select("id,title,body,url,is_read,created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(30)
      .then(({ data }) => setNotifs((data ?? []) as Notif[]));
  }, [user]);

  const unread = (notifs ?? []).filter((n) => !n.is_read).length;

  return (
    <AccountSubPage title="Notification" accent="settings">
      {/* Preferences live inside this page, not dumped on the hub */}
      {user && (
        <AccountSettings
          section="notifications"
          userId={user.id}
          email={user.email}
          providers={(user.app_metadata?.providers as string[] | undefined) ?? []}
          hasStore={hasStore}
        />
      )}

      <Card className="rounded-3xl shadow-sm">
        <CardContent className="space-y-3 p-5">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            <Bell className="h-4 w-4" /> Your alerts
            {unread > 0 && (
              <span className="rounded-full bg-[var(--brand-orange)] px-2 py-0.5 text-[10px] font-bold text-white">
                {unread} new
              </span>
            )}
          </h2>
          {notifs === null ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : notifs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No notifications yet — order updates, offers and price drops will show here.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {notifs.map((n) => {
                const inner = (
                  <>
                    <p className={`text-sm ${n.is_read ? "" : "font-semibold"}`}>{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(n.created_at).toLocaleDateString()}
                    </p>
                  </>
                );
                return (
                  <li key={n.id} className="py-2.5">
                    {n.url ? (
                      <Link to={n.url} className="block transition hover:opacity-80">{inner}</Link>
                    ) : inner}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </AccountSubPage>
  );
}
