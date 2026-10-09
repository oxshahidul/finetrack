import { useQuery } from "@tanstack/react-query";
import { Bell, Megaphone, AlertCircle, CheckCircle2, Info, Pin } from "lucide-react";
import { myService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, EmptyState, Badge, Skeleton } from "../../components/ui";
import { formatDateTime, timeAgo, cn } from "../../utils";

const TYPE_META = {
  announcement: { label: "Announcement", icon: Megaphone, variant: "info" },
  fine_added: { label: "Fine Added", icon: AlertCircle, variant: "danger" },
  payment_updated: { label: "Payment", icon: CheckCircle2, variant: "success" },
  fine_removed: { label: "Fine Removed", icon: Info, variant: "warning" },
  general: { label: "General", icon: Bell, variant: "muted" },
};

export default function StudentNotices() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-notices"],
    queryFn: () => myService.notices({ limit: 100 }),
  });

  return (
    <PageContainer>
      <PageHeader title="Notifications" description="Notices and updates from your teachers." icon={Bell} />

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
          ) : (data?.items || []).length === 0 ? (
            <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
          ) : (
            <ul className="divide-y divide-border">
              {data.items.map((n) => {
                const meta = TYPE_META[n.type] || TYPE_META.general;
                return (
                  <li key={n._id} className={cn("p-5 flex gap-3", n.isPinned && "bg-amber-500/5")}>
                    <div className="rounded-lg bg-accent p-2 text-muted-foreground shrink-0">
                      <meta.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {n.isPinned && <Pin className="h-3 w-3 text-amber-500" />}
                        <p className="font-semibold">{n.title}</p>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{n.body}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        From {n.sentBy?.name || "—"} • {formatDateTime(n.createdAt)} • {timeAgo(n.createdAt)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
