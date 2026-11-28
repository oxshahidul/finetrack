import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  User, Mail, Phone, Building2, GraduationCap, Calendar, Wallet, Gavel, Bell, Download, Hash,
} from "lucide-react";
import { dashboardService, paymentService, apiRoot } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Button, Avatar, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatMoney, formatDate, getPenaltyMeta, getPaymentMethodMeta, downloadBlob, timeAgo } from "../../utils";
import toast from "react-hot-toast";

export default function StudentDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: dashboardService.student,
  });

  const s = data?.student;
  const summary = s?.summary || {};
  const symbol = "৳";

  const downloadReceipt = async (paymentId, receiptNo) => {
    try {
      const token = localStorage.getItem("finetrack_token");
      const res = await fetch(`${apiRoot}${paymentService.receiptUrl(paymentId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      downloadBlob(blob, `receipt-${receiptNo}.pdf`);
    } catch (err) {
      toast.error(err?.message || "Receipt download failed");
    }
  };

  const summaryCards = [
    { label: "Chocolate", value: summary.chocolate ?? 0, emoji: "🍫", color: "bg-amber-500/10 text-amber-600" },
    { label: "Kacchi", value: summary.kacchi ?? 0, emoji: "🍛", color: "bg-orange-500/10 text-orange-600" },
    { label: "Duck", value: summary.duck ?? 0, emoji: "🦆", color: "bg-emerald-500/10 text-emerald-600" },
    { label: "A+ Count", value: summary.aPlusCount ?? 0, emoji: "🏆", color: "bg-violet-500/10 text-violet-600" },
    { label: "Total Due", value: formatMoney(summary.totalDue, symbol), emoji: "💰", color: "bg-red-500/10 text-red-600" },
    { label: "Total Paid", value: formatMoney(summary.totalPaid, symbol), emoji: "✅", color: "bg-blue-500/10 text-blue-600" },
  ];

  return (
    <PageContainer>
      <PageHeader title="My Dashboard" description="Your penalties, payments and recent activity." icon={GraduationCap} />

      {/* Profile card */}
      {isLoading ? (
        <Card><CardContent><Skeleton className="h-32 w-full" /></CardContent></Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Avatar name={s?.name} src={s?.photo} className="h-20 w-20 text-2xl" />
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{s?.name}</h1>
              <p className="text-sm text-muted-foreground">{s?.studentId}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="info">{s?.department}</Badge>
                <Badge variant="muted">Semester {s?.semester}</Badge>
                <Badge variant="muted">Batch {s?.batch}</Badge>
                <Badge variant={s?.status === "active" ? "success" : "muted"}>{s?.status}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <Card key={i} className="p-4"><Skeleton className="h-20" /></Card>)
        ) : (
          summaryCards.map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="p-4">
                <div className={`inline-flex rounded-lg ${c.color} p-2 text-lg`}>{c.emoji}</div>
                <p className="text-xs text-muted-foreground mt-2">{c.label}</p>
                <p className="text-lg font-bold">{c.value}</p>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      {/* Recent penalties */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gavel className="h-4 w-4" /> Recent Penalties</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "date", header: "Date", render: (p) => formatDate(p.date) },
              { key: "type", header: "Type", render: (p) => { const m = getPenaltyMeta(p.type); return `${m.emoji} ${m.label}`; } },
              { key: "subject", header: "Subject", render: (p) => p.subject || "—" },
              { key: "reason", header: "Reason", render: (p) => p.reason || "—" },
              { key: "amount", header: "Amount", render: (p) => formatMoney(p.amount, symbol) },
              { key: "status", header: "Status", render: (p) => <Badge variant={p.status === "paid" ? "success" : p.status === "partial" ? "warning" : "danger"}>{p.status}</Badge> },
            ]}
            data={data?.penalties || []}
            loading={isLoading}
            emptyState={<EmptyState icon={Gavel} title="No penalties assigned" description="You're doing great! Keep it up." />}
          />
        </CardContent>
      </Card>

      {/* Recent payments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Wallet className="h-4 w-4" /> Recent Payments</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "receiptNo", header: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
              { key: "paymentDate", header: "Date", render: (p) => formatDate(p.paymentDate) },
              { key: "method", header: "Method", render: (p) => { const m = getPaymentMethodMeta(p.method); return <span className="inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${m.color}`} />{m.label}</span>; } },
              { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount, symbol)}</span> },
              { key: "actions", header: "", render: (p) => (
                <Button variant="ghost" size="icon" onClick={() => downloadReceipt(p._id, p.receiptNo)}>
                  <Download className="h-4 w-4" />
                </Button>
              )},
            ]}
            data={data?.payments || []}
            loading={isLoading}
            emptyState={<EmptyState icon={Wallet} title="No payments yet" />}
          />
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notification Center</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {(data?.notices || []).length === 0 ? (
            <EmptyState icon={Bell} title="No notifications" />
          ) : (
            <ul className="divide-y divide-border">
              {data.notices.map((n) => (
                <li key={n._id} className="px-5 py-3 flex items-start gap-3">
                  <div className="rounded-lg bg-accent p-2 text-muted-foreground"><Bell className="h-4 w-4" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
