import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Gavel, Plus, Trash2, Pencil, Users, Settings2, Calculator, X, Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { penaltyService, studentService } from "../../services";
import { computePreview } from "../../utils/penaltyPreview";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea, Modal, ConfirmDialog, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { PENALTY_TYPES, formatDate, formatMoney, getPenaltyMeta } from "../../utils";

export default function PenaltiesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: "", type: "", department: "", status: "" });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [assignOpen, setAssignOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [customListOpen, setCustomListOpen] = useState(false);

  // assign form
  const [form, setForm] = useState({
    studentId: "", type: "class_miss", quantity: 1, subject: "", course: "",
    reason: "", remarks: "", date: new Date().toISOString().slice(0, 10),
    customPenalty: "", customPenaltyId: "", customKind: "money", amount: 0,
  });
  const [bulkStudentIds, setBulkStudentIds] = useState([]);
  const [customForm, setCustomForm] = useState({ name: "", description: "", kind: "money", defaultAmount: 100, defaultQuantity: 1 });

  const queryParams = useMemo(() => ({ page, limit: 10, ...appliedFilters }), [page, appliedFilters]);

  const { data, isLoading } = useQuery({
    queryKey: ["penalties", queryParams],
    queryFn: () => penaltyService.list(queryParams),
    keepPreviousData: true,
  });

  const { data: studentsData } = useQuery({
    queryKey: ["students-all"],
    queryFn: () => studentService.list({ limit: 100 }),
  });

  const { data: customPenalties } = useQuery({
    queryKey: ["custom-penalties"],
    queryFn: penaltyService.listCustom,
  });

  const createMutation = useMutation({
    mutationFn: penaltyService.create,
    onSuccess: () => {
      toast.success("Penalty assigned.");
      queryClient.invalidateQueries(["penalties"]);
      queryClient.invalidateQueries(["students"]);
      queryClient.invalidateQueries(["teacher-dashboard"]);
      setAssignOpen(false);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const bulkMutation = useMutation({
    mutationFn: penaltyService.bulk,
    onSuccess: (data) => {
      toast.success(`${data.count} penalties assigned.`);
      queryClient.invalidateQueries(["penalties"]);
      queryClient.invalidateQueries(["students"]);
      queryClient.invalidateQueries(["teacher-dashboard"]);
      setBulkOpen(false);
      setBulkStudentIds([]);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => penaltyService.update(id, payload),
    onSuccess: () => {
      toast.success("Penalty updated.");
      queryClient.invalidateQueries(["penalties"]);
      setAssignOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: penaltyService.remove,
    onSuccess: () => {
      toast.success("Penalty deleted.");
      queryClient.invalidateQueries(["penalties"]);
      queryClient.invalidateQueries(["students"]);
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const createCustomMutation = useMutation({
    mutationFn: penaltyService.createCustom,
    onSuccess: () => {
      toast.success("Custom penalty created.");
      queryClient.invalidateQueries(["custom-penalties"]);
      setCustomOpen(false);
      setCustomForm({ name: "", description: "", kind: "money", defaultAmount: 100, defaultQuantity: 1 });
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteCustomMutation = useMutation({
    mutationFn: penaltyService.removeCustom,
    onSuccess: () => {
      toast.success("Custom penalty deleted.");
      queryClient.invalidateQueries(["custom-penalties"]);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  // Live preview of computed outcome
  const preview = useMemo(() => computePreview(form, customPenalties || []), [form, customPenalties]);

  const openAssign = () => {
    setEditing(null);
    setForm({
      studentId: "", type: "class_miss", quantity: 1, subject: "", course: "",
      reason: "", remarks: "", date: new Date().toISOString().slice(0, 10),
      customPenalty: "", customPenaltyId: "", customKind: "money", amount: 0,
    });
    setAssignOpen(true);
  };

  const openEdit = (penalty) => {
    setEditing(penalty);
    setForm({
      studentId: penalty.student?._id || penalty.student,
      type: penalty.type, quantity: penalty.quantity,
      subject: penalty.subject, course: penalty.course,
      reason: penalty.reason, remarks: penalty.remarks,
      date: new Date(penalty.date).toISOString().slice(0, 10),
      customPenalty: penalty.customPenalty, customPenaltyId: "", customKind: "money",
      amount: penalty.amount,
    });
    setAssignOpen(true);
  };

  const handleSave = () => {
    if (!form.studentId) { toast.error("Please select a student."); return; }
    const payload = { ...form };
    if (editing) updateMutation.mutate({ id: editing._id, payload });
    else createMutation.mutate(payload);
  };

  const handleBulk = () => {
    if (bulkStudentIds.length === 0) { toast.error("Select at least one student."); return; }
    bulkMutation.mutate({ studentIds: bulkStudentIds, ...form });
  };

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1); };
  const clearFilters = () => { setFilters({ search: "", type: "", department: "", status: "" }); setAppliedFilters({}); setPage(1); };

  const columns = [
    {
      key: "student", header: "Student", sortable: true,
      render: (p) => (
        <div>
          <p className="font-medium">{p.student?.name || "—"}</p>
          <p className="text-xs text-muted-foreground">{p.student?.studentId}</p>
        </div>
      ),
    },
    {
      key: "type", header: "Type",
      render: (p) => {
        const m = getPenaltyMeta(p.type);
        return <span>{m.emoji} {p.type === "custom" ? p.customPenalty || "Custom" : m.label}</span>;
      },
    },
    { key: "subject", header: "Subject", render: (p) => p.subject || "—" },
    { key: "course", header: "Course", render: (p) => p.course || "—" },
    { key: "date", header: "Date", sortable: true, render: (p) => formatDate(p.date) },
    { key: "quantity", header: "Qty" },
    {
      key: "amount", header: "Amount",
      render: (p) => p.amount > 0 ? <span className="font-semibold">{formatMoney(p.amount)}</span> : <span className="text-muted-foreground">—</span>,
    },
    {
      key: "status", header: "Status",
      render: (p) => (
        <Badge variant={p.status === "paid" ? "success" : p.status === "partial" ? "warning" : "danger"}>
          {p.status}
        </Badge>
      ),
    },
    {
      key: "actions", header: "",
      render: (p) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(p)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader title="Penalty Management" description="Assign, edit and track student penalties with auto-calculation." icon={Gavel}>
        <Button variant="outline" onClick={() => setCustomListOpen(true)}>
          <Settings2 className="h-4 w-4" /> Custom Penalties
        </Button>
        <Button variant="outline" onClick={() => setBulkOpen(true)}>
          <Users className="h-4 w-4" /> Bulk Assign
        </Button>
        <Button onClick={openAssign}>
          <Plus className="h-4 w-4" /> Assign Penalty
        </Button>
      </PageHeader>

      {/* Penalty rule cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {PENALTY_TYPES.filter((p) => p.value !== "custom").map((p) => (
          <Card key={p.value} className="p-4">
            <div className="text-3xl">{p.emoji}</div>
            <p className="text-xs text-muted-foreground mt-1">{p.label}</p>
            <p className="font-semibold">{p.unit}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <Label>Search</Label>
            <Input value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} placeholder="Reason, subject..." />
          </div>
          <div>
            <Label>Type</Label>
            <Select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
              <option value="">All</option>
              {PENALTY_TYPES.map((p) => <option key={p.value} value={p.value}>{p.emoji} {p.label}</option>)}
            </Select>
          </div>
          <div>
            <Label>Department</Label>
            <Input value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </Select>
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
        emptyState={<EmptyState icon={Gavel} title="No penalties" description="Assign a penalty to get started." />}
      />

      {/* Assign / Edit Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={editing ? "Edit Penalty" : "Assign Penalty"}
        description={editing ? `Editing penalty` : "Auto-calculated based on penalty rules."}
        className="max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Student *</Label>
            <Select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} disabled={!!editing}>
              <option value="">Select student</option>
              {(studentsData?.items || []).map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.studentId}) — {s.department} Sem {s.semester}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Penalty Type *</Label>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, customPenaltyId: "" })}>
              {PENALTY_TYPES.map((p) => <option key={p.value} value={p.value}>{p.emoji} {p.label}</option>)}
            </Select>
          </div>
          <div>
            <Label>Quantity</Label>
            <Input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
          </div>
          {form.type === "custom" && (
            <>
              <div>
                <Label>Custom Penalty Template</Label>
                <Select
                  value={form.customPenaltyId}
                  onChange={(e) => {
                    const cp = (customPenalties || []).find((x) => x._id === e.target.value);
                    setForm({ ...form, customPenaltyId: e.target.value, customPenalty: cp?.name || "", customKind: cp?.kind || "money", amount: cp?.defaultAmount || 0 });
                  }}
                >
                  <option value="">— Manual —</option>
                  {(customPenalties || []).map((c) => <option key={c._id} value={c._id}>{c.name} ({c.kind})</option>)}
                </Select>
              </div>
              {!form.customPenaltyId && (
                <>
                  <div>
                    <Label>Custom Name</Label>
                    <Input value={form.customPenalty} onChange={(e) => setForm({ ...form, customPenalty: e.target.value })} placeholder="Late Submission" />
                  </div>
                  <div>
                    <Label>Kind</Label>
                    <Select value={form.customKind} onChange={(e) => setForm({ ...form, customKind: e.target.value })}>
                      <option value="money">Money</option>
                      <option value="chocolate">Chocolate</option>
                      <option value="kacchi">Kacchi</option>
                      <option value="duck">Duck</option>
                      <option value="a_plus">A+ (Duck)</option>
                      <option value="presentation_fee">Presentation Fee</option>
                    </Select>
                  </div>
                  {form.customKind === "money" || form.customKind === "presentation_fee" ? (
                    <div>
                      <Label>Amount per unit</Label>
                      <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
          <div>
            <Label>Subject</Label>
            <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Math 101" />
          </div>
          <div>
            <Label>Course Code</Label>
            <Input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="CSE-101" />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Reason</Label>
            <Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Missed two consecutive classes" />
          </div>
          <div className="sm:col-span-2">
            <Label>Remarks</Label>
            <Textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional remarks" />
          </div>

          {/* Live preview */}
          <div className="sm:col-span-2 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-2 text-primary text-sm font-semibold mb-2">
              <Calculator className="h-4 w-4" /> Auto-Calculated Outcome
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center text-sm">
              <div><p className="text-xs text-muted-foreground">🍫</p><p className="font-bold">{preview.chocolate}</p></div>
              <div><p className="text-xs text-muted-foreground">🍛</p><p className="font-bold">{preview.kacchi}</p></div>
              <div><p className="text-xs text-muted-foreground">🦆</p><p className="font-bold">{preview.duck}</p></div>
              <div><p className="text-xs text-muted-foreground">🏆</p><p className="font-bold">{preview.aPlusCount}</p></div>
              <div><p className="text-xs text-muted-foreground">🎤</p><p className="font-bold">{preview.presentationFee}</p></div>
              <div><p className="text-xs text-muted-foreground">💰</p><p className="font-bold">{formatMoney(preview.amount)}</p></div>
            </div>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editing ? "Save Changes" : "Assign Penalty"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Bulk Assign Modal */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="Bulk Assign Penalty" description="Assign the same penalty to multiple students at once." className="max-w-2xl">
        <div className="space-y-4">
          <div>
            <Label>Select Students ({bulkStudentIds.length} selected)</Label>
            <div className="max-h-48 overflow-y-auto border border-border rounded-lg p-2 space-y-1">
              {(studentsData?.items || []).map((s) => (
                <label key={s._id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-accent cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkStudentIds.includes(s._id)}
                    onChange={() => {
                      if (bulkStudentIds.includes(s._id)) setBulkStudentIds(bulkStudentIds.filter((x) => x !== s._id));
                      else setBulkStudentIds([...bulkStudentIds, s._id]);
                    }}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="text-sm">{s.name} ({s.studentId}) — {s.department}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {PENALTY_TYPES.map((p) => <option key={p.value} value={p.value}>{p.emoji} {p.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>Quantity</Label>
              <Input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Subject</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
            <div>
              <Label>Course</Label>
              <Input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Reason</Label>
              <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button onClick={handleBulk} disabled={bulkMutation.isPending}>
              Assign to {bulkStudentIds.length} students
            </Button>
          </div>
        </div>
      </Modal>

      {/* Custom penalty list modal */}
      <Modal open={customListOpen} onClose={() => setCustomListOpen(false)} title="Custom Penalties" description="Templates you can reuse when assigning custom penalties." className="max-w-xl">
        <div className="space-y-3">
          <Button onClick={() => setCustomOpen(true)} className="w-full"><Plus className="h-4 w-4" /> Create New</Button>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {(customPenalties || []).length === 0 ? (
              <EmptyState icon={Sparkles} title="No custom penalties yet" description="Create one to reuse it later." />
            ) : (
              (customPenalties || []).map((c) => (
                <div key={c._id} className="flex items-center justify-between border border-border rounded-lg p-3">
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.kind} • {c.defaultAmount || c.defaultQuantity}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deleteCustomMutation.mutate(c._id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Create custom penalty modal */}
      <Modal open={customOpen} onClose={() => setCustomOpen(false)} title="New Custom Penalty" className="max-w-md">
        <div className="space-y-3">
          <div>
            <Label>Name *</Label>
            <Input value={customForm.name} onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })} placeholder="Late Submission" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={customForm.description} onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })} />
          </div>
          <div>
            <Label>Kind</Label>
            <Select value={customForm.kind} onChange={(e) => setCustomForm({ ...customForm, kind: e.target.value })}>
              <option value="money">Money</option>
              <option value="chocolate">Chocolate</option>
              <option value="kacchi">Kacchi</option>
              <option value="duck">Duck</option>
              <option value="a_plus">A+ (Duck)</option>
              <option value="presentation_fee">Presentation Fee</option>
            </Select>
          </div>
          {(customForm.kind === "money" || customForm.kind === "presentation_fee") && (
            <div>
              <Label>Default Amount</Label>
              <Input type="number" value={customForm.defaultAmount} onChange={(e) => setCustomForm({ ...customForm, defaultAmount: Number(e.target.value) })} />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCustomOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!customForm.name) { toast.error("Name required"); return; }
              createCustomMutation.mutate(customForm);
            }} disabled={createCustomMutation.isPending}>Create</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete penalty?"
        description="This action cannot be undone."
        confirmLabel="Delete"
      />
    </PageContainer>
  );
}
