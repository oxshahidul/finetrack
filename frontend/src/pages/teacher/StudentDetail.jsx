import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, User, Mail, Phone, Building2, GraduationCap, Calendar,
  Wallet, Gavel, Cookie, Trophy, Download, ScrollText, Hash,
} from "lucide-react";
import toast from "react-hot-toast";
import { studentService, penaltyService, paymentService, apiRoot } from "../../services";
import { PageContainer } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Button, Avatar, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatMoney, formatDate, getPenaltyMeta, getPaymentMethodMeta, downloadBlob } from "../../utils";

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: student, isLoading } = useQuery({
    queryKey: ["student", id],
    queryFn: () => studentService.get(id),
    enabled: !!id,
  });

  const { data: penaltiesData } = useQuery({
    queryKey: ["student-penalties", id],
    queryFn: () => penaltyService.list({ studentId: id, limit: 100 }),
    enabled: !!id,
  });

  const { data: paymentsData } = useQuery({
    queryKey: ["student-payments", id],
    queryFn: () => paymentService.list({ studentId: id, limit: 100 }),
    enabled: !!id,
  });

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

  const s = student;
  const symbol = "৳";

  const info = [
    { label: "Student ID", value: s?.studentId, icon: Hash },
    { label: "Email", value: s?.email, icon: Mail },
    { label: "Phone", value: s?.phone, icon: Phone },
    { label: "Department", value: s?.department, icon: Building2 },
    { label: "Semester", value: s?.semester, icon: GraduationCap },
    { label: "Batch", value: s?.batch, icon: Calendar },
    { label: "Roll Number", value: s?.rollNumber, icon: Hash },
    { label: "Status", value: s?.status, icon: User },
  ];

  const summaryCards = [
    { label: "Chocolate", value: s?.summary?.chocolate ?? 0, emoji: "🍫", color: "bg-amber-500/10 text-amber-600" },
    { label: "Kacchi", value: s?.summary?.kacchi ?? 0, emoji: "🍛", color: "bg-orange-500/10 text-orange-600" },
    { label: "Duck", value: s?.summary?.duck ?? 0, emoji: "🦆", color: "bg-emerald-500/10 text-emerald-600" },
    { label: "A+ Count", value: s?.summary?.aPlusCount ?? 0, emoji: "🏆", color: "bg-violet-500/10 text-violet-600" },
    { label: "Total Due", value: formatMoney(s?.summary?.totalDue, symbol), emoji: "💰", color: "bg-red-500/10 text-red-600" },
    { label: "Total Paid", value: formatMoney(s?.summary?.totalPaid, symbol), emoji: "✅", color: "bg-blue-500/10 text-blue-600" },
  ];

  return (
    <PageContainer>
      <Link to="/students" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> Back to students
      </Link>

      {isLoading || !s ? (
        <Card><CardContent><Skeleton className="h-40 w-full" /></CardContent></Card>
      ) : (
        <>
          {/* Profile header */}
          <Card>
            <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Avatar name={s.name} src={s.photo} className="h-20 w-20 text-2xl" />
              <div className="flex-1">
                <h1 className="text-2xl font-bold">{s.name}</h1>
                <p className="text-sm text-muted-foreground">{s.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="info">{s.department}</Badge>
                  <Badge variant="muted">Semester {s.semester}</Badge>
                  <Badge variant="muted">Batch {s.batch}</Badge>
                  <Badge variant={s.status === "active" ? "success" : "muted"}>{s.status}</Badge>
                </div>
              </div>
              <Button variant="outline" onClick={() => navigate("/students")}>
                <User className="h-4 w-4" /> Edit
              </Button>
            </CardContent>
          </Card>

          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {summaryCards.map((c) => (
              <Card key={c.label} className="p-4">
                <div className={`inline-flex rounded-lg ${c.color} p-2 text-lg`}>{c.emoji}</div>
                <p className="text-xs text-muted-foreground mt-2">{c.label}</p>
                <p className="text-lg font-bold">{c.value}</p>
              </Card>
            ))}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {info.map((i) => (
              <Card key={i.label} className="p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <i.icon className="h-3.5 w-3.5" /> {i.label}
                </div>
                <p className="text-sm font-medium mt-1 truncate">{i.value || "—"}</p>
              </Card>
            ))}
          </div>

          {/* Penalty history */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Gavel className="h-4 w-4" /> Penalty History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable
                columns={[
                  { key: "date", header: "Date", render: (p) => formatDate(p.date) },
                  { key: "type", header: "Type", render: (p) => {
                    const m = getPenaltyMeta(p.type);
                    return <span>{m.emoji} {m.label}</span>;
                  }},
                  { key: "subject", header: "Subject", render: (p) => p.subject || "—" },
                  { key: "reason", header: "Reason", render: (p) => p.reason || "—" },
                  { key: "quantity", header: "Qty" },
                  { key: "amount", header: "Amount", render: (p) => formatMoney(p.amount, symbol) },
                  { key: "status", header: "Status", render: (p) => (
                    <Badge variant={p.status === "paid" ? "success" : p.status === "partial" ? "warning" : "danger"}>
                      {p.status}
                    </Badge>
                  )},
                ]}
                data={penaltiesData?.items || []}
                loading={!penaltiesData}
                emptyState={<EmptyState icon={Gavel} title="No penalties" />}
              />
            </CardContent>
          </Card>

          {/* Payment history */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Wallet className="h-4 w-4" /> Payment History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable
                columns={[
                  { key: "receiptNo", header: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
                  { key: "paymentDate", header: "Date", render: (p) => formatDate(p.paymentDate) },
                  { key: "method", header: "Method", render: (p) => {
                    const m = getPaymentMethodMeta(p.method);
                    return <span className="inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${m.color}`} />{m.label}</span>;
                  }},
                  { key: "transactionId", header: "Txn ID", render: (p) => <span className="font-mono text-xs">{p.transactionId || "—"}</span> },
                  { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount, symbol)}</span> },
                  { key: "actions", header: "Receipt", render: (p) => (
                    <Button variant="ghost" size="icon" onClick={() => downloadReceipt(p._id, p.receiptNo)} title="Download PDF">
                      <Download className="h-4 w-4" />
                    </Button>
                  )},
                ]}
                data={paymentsData?.items || []}
                loading={!paymentsData}
                emptyState={<EmptyState icon={Wallet} title="No payments yet" />}
              />
            </CardContent>
          </Card>
        </>
      )}
    </PageContainer>
  );
}
