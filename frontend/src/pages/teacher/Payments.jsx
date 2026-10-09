import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Wallet, Plus, Trash2, Download, Filter, Banknote, Smartphone, Building2, X,
} from "lucide-react";
import toast from "react-hot-toast";
import { paymentService, studentService, penaltyService, apiRoot } from "../../services";
import { PageContainer, PageHeader, StatCard } from "../../components/common/StatCard";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea, Modal, ConfirmDialog, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { PAYMENT_METHODS, formatDate, formatMoney, getPaymentMethodMeta, downloadBlob } from "../../utils";

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ studentId: "", method: "", fromDate: "", toDate: "" });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [form, setForm] = useState({
    studentId: "", penaltyId: "", amount: 0, paymentType: "full",
    method: "cash", transactionId: "", paymentDate: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const queryParams = useMemo(() => ({ page, limit: 10, ...appliedFilters }), [page, appliedFilters]);

  const { data, isLoading } = useQuery({
    queryKey: ["payments", queryParams],
    queryFn: () => paymentService.list(queryParams),
    keepPreviousData: true,
  });

  const { data: studentsData } = useQuery({
    queryKey: ["students-all"],
    queryFn: () => studentService.list({ limit: 100 }),
  });

  const { data: studentPenalties } = useQuery({
    queryKey: ["student-penalties-unpaid", form.studentId],
    queryFn: () => penaltyService.list({ studentId: form.studentId, status: "pending", limit: 50 }),
    enabled: !!form.studentId,
  });

  const createMutation = useMutation({
    mutationFn: paymentService.create,
    onSuccess: () => {
      toast.success("Payment recorded.");
      queryClient.invalidateQueries(["payments"]);
      queryClient.invalidateQueries(["students"]);
      queryClient.invalidateQueries(["teacher-dashboard"]);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: paymentService.remove,
    onSuccess: () => {
      toast.success("Payment deleted.");
      queryClient.invalidateQueries(["payments"]);
      queryClient.invalidateQueries(["students"]);
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const openCreate = () => {
    setForm({
      studentId: "", penaltyId: "", amount: 0, paymentType: "full",
      method: "cash", transactionId: "", paymentDate: new Date().toISOString().slice(0, 10),
      note: "",
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.studentId || !form.amount || form.amount <= 0) {
      toast.error("Student and positive amount are required.");
      return;
    }
    createMutation.mutate(form);
  };

  const handleDownload = async (paymentId, receiptNo) => {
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

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1); };
  const clearFilters = () => { setFilters({ studentId: "", method: "", fromDate: "", toDate: "" }); setAppliedFilters({}); setPage(1); };

  // Stats
  const totalAmount = (data?.items || []).reduce((s, p) => s + p.amount, 0);
  const methodStats = PAYMENT_METHODS.map((m) => ({
    ...m,
    total: (data?.items || []).filter((p) => p.method === m.value).reduce((s, p) => s + p.amount, 0),
  }));

  const columns = [
    { key: "receiptNo", header: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
    {
      key: "student", header: "Student",
      render: (p) => (
        <div>
          <p className="font-medium">{p.student?.name || "—"}</p>
          <p className="text-xs text-muted-foreground">{p.student?.studentId}</p>
        </div>
      ),
    },
    { key: "paymentDate", header: "Date", sortable: true, render: (p) => formatDate(p.paymentDate) },
    {
      key: "method", header: "Method",
      render: (p) => {
        const m = getPaymentMethodMeta(p.method);
        return <span className="inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${m.color}`} />{m.label}</span>;
      },
    },
    { key: "transactionId", header: "Txn ID", render: (p) => <span className="font-mono text-xs">{p.transactionId || "—"}</span> },
    { key: "paymentType", header: "Type", render: (p) => <Badge variant={p.paymentType === "full" ? "success" : "warning"}>{p.paymentType}</Badge> },
    { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount)}</span> },
    {
      key: "actions", header: "",
      render: (p) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => handleDownload(p._id, p.receiptNo)} title="Receipt">
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(p)} className="text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader title="Payments" description="Record, track and receipt student payments." icon={Wallet}>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Record Payment</Button>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard title="Total (this page)" value={formatMoney(totalAmount)} icon={Wallet} accent="emerald" />
        {methodStats.map((m, i) => (
          <StatCard key={m.value} title={m.label} value={formatMoney(m.total)} icon={m.value === "cash" ? Banknote : m.value === "bank" ? Building2 : Smartphone} accent={["primary", "amber", "violet", "rose", "blue"][i]} delay={0.05 * i} />
        ))}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <Label>Student</Label>
            <Select value={filters.studentId} onChange={(e) => setFilters((f) => ({ ...f, studentId: e.target.value }))}>
              <option value="">All</option>
              {(studentsData?.items || []).map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
            </Select>
          </div>
          <div>
            <Label>Method</Label>
            <Select value={filters.method} onChange={(e) => setFilters((f) => ({ ...f, method: e.target.value }))}>
              <option value="">All</option>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </div>
          <div>
            <Label>From Date</Label>
            <Input type="date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} />
          </div>
          <div>
            <Label>To Date</Label>
            <Input type="date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} />
          </div>
          <div className="flex items-end gap-2">
            <Button variant="outline" onClick={clearFilters} className="flex-1">Clear</Button>
            <Button onClick={applyFilters} className="flex-1">Apply</Button>
          </div>
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={data?.items || []}
        loading={isLoading}
        pagination={data?.pagination}
        onPageChange={setPage}
        emptyState={<EmptyState icon={Wallet} title="No payments recorded" />}
      />

      {/* Create modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment" className="max-w-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Student *</Label>
            <Select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value, penaltyId: "" })}>
              <option value="">Select student</option>
              {(studentsData?.items || []).map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId}) — Due: {formatMoney(s.summary?.totalDue)}</option>)}
            </Select>
          </div>

          {form.studentId && studentPenalties?.items?.length > 0 && (
            <div className="sm:col-span-2">
              <Label>Linked Penalty (optional)</Label>
              <Select value={form.penaltyId} onChange={(e) => {
                const p = studentPenalties.items.find((x) => x._id === e.target.value);
                setForm({ ...form, penaltyId: e.target.value, amount: p?.dueAmount || form.amount });
              }}>
                <option value="">— None —</option>
                {studentPenalties.items.map((p) => (
                  <option key={p._id} value={p._id}>{p.type} • {formatDate(p.date)} • Due: {formatMoney(p.dueAmount)}</option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <Label>Amount *</Label>
            <Input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Payment Type</Label>
            <Select value={form.paymentType} onChange={(e) => setForm({ ...form, paymentType: e.target.value })}>
              <option value="full">Full</option>
              <option value="partial">Partial</option>
            </Select>
          </div>
          <div>
            <Label>Method *</Label>
            <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </div>
          <div>
            <Label>Transaction ID</Label>
            <Input value={form.transactionId} onChange={(e) => setForm({ ...form, transactionId: e.target.value })} placeholder="For digital methods" />
          </div>
          <div>
            <Label>Payment Date</Label>
            <Input type="date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Note</Label>
            <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending}>Record Payment</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete payment?"
        description={`This will delete receipt ${confirmDelete?.receiptNo}.`}
        confirmLabel="Delete"
      />
    </PageContainer>
  );
}
