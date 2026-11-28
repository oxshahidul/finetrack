import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Users, Plus, Upload, Download, Pencil, Trash2, Eye, Search, Filter, X, FileSpreadsheet, FileDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { studentService, apiRoot } from "../../services";
import { useMasters, FALLBACK_DEPARTMENTS, FALLBACK_SEMESTERS, fallbackBatches } from "../../hooks/useMasters";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Button, Card, CardContent, Input, Label, Select, Modal, ConfirmDialog, Avatar, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDate, formatMoney, downloadBlob } from "../../utils";

const DEPARTMENTS = FALLBACK_DEPARTMENTS;
const STATUSES = ["active", "inactive", "graduated"];
const SEMESTERS = FALLBACK_SEMESTERS;
const BATCH_NUMBERS = [67, 68, 69, 70, 71, 72, 73, 74, 75];

// Batch options follow the department, e.g. CSE -> CSE-67 ... CSE-75
const batchOptions = fallbackBatches;

const emptyForm = {
  name: "", studentId: "", password: "",
  department: "CSE", semester: 1, batch: "CSE-67",
  status: "active",
};

export default function StudentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filters, setFilters] = useState({ search: "", department: "", semester: "", batch: "", status: "" });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  // Admin-managed dropdown options (hook already falls back to built-ins)
  const { departments: deptOpts, semesters: semOpts, batchesByDept: batchOptsFor } = useMasters();

  const queryParams = useMemo(() => ({
    page, limit, ...appliedFilters,
    sortBy: appliedFilters.sortBy || "createdAt",
    sortOrder: appliedFilters.sortOrder || "asc",
  }), [page, limit, appliedFilters]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["students", queryParams],
    queryFn: () => studentService.list(queryParams),
    keepPreviousData: true,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => studentService.create(payload),
    onSuccess: (student) => {
      const pwd = form.password || "Bu@1234";
      toast.success(`Student created. Login — ID: ${student.studentId} / Password: ${pwd}`, { duration: 7000 });
      queryClient.invalidateQueries(["students"]);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || "Create failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => studentService.update(id, payload),
    onSuccess: () => {
      toast.success("Student updated.");
      queryClient.invalidateQueries(["students"]);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || "Update failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => studentService.remove(id),
    onSuccess: () => {
      toast.success("Student deleted.");
      queryClient.invalidateQueries(["students"]);
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err?.message || "Delete failed"),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids) => studentService.bulkDelete(ids),
    onSuccess: (data) => {
      toast.success(`${data.deletedCount} students deleted.`);
      queryClient.invalidateQueries(["students"]);
      setSelectedIds([]);
    },
    onError: (err) => toast.error(err?.message || "Bulk delete failed"),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      name: student.name || "",
      studentId: student.studentId || "",
      password: "",
      department: student.department || "CSE",
      semester: student.semester || 1,
      batch: student.batch || "CSE-67",
      status: student.status || "active",
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.studentId || !form.department) {
      toast.error("Name, Student ID and Department are required.");
      return;
    }
    const payload = { ...form, semester: Number(form.semester) };
    if (editing) {
      if (!payload.password) delete payload.password;
      updateMutation.mutate({ id: editing._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters });
    setPage(1);
    setShowFilters(false);
  };

  const handleClearFilters = () => {
    setFilters({ search: "", department: "", semester: "", batch: "", status: "" });
    setAppliedFilters({});
    setPage(1);
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem("finetrack_token");
      const url = `${apiRoot}${studentService.exportUrl(appliedFilters)}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      downloadBlob(blob, "students.xlsx");
      toast.success("Exported students.xlsx");
    } catch (err) {
      toast.error(err?.message || "Export failed");
    }
  };

  const handleTemplate = async () => {
    try {
      const token = localStorage.getItem("finetrack_token");
      const url = `${apiRoot}${studentService.templateUrl()}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Template download failed");
      const blob = await res.blob();
      downloadBlob(blob, "student-import-template.xlsx");
      toast.success("Template downloaded — fill it and Import.");
    } catch (err) {
      toast.error(err?.message || "Template download failed");
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await studentService.importFile(file);
      toast.success(`Imported ${result.created} students. Skipped: ${result.skipped}`);
      queryClient.invalidateQueries(["students"]);
    } catch (err) {
      toast.error(err?.message || "Import failed");
    }
    e.target.value = "";
  };

  const columns = [
    {
      key: "name", header: "Student", sortable: true,
      render: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.name} src={s.photo} className="h-9 w-9 text-xs" />
          <div>
            <p className="font-medium">{s.name}</p>
            <p className="text-xs text-muted-foreground font-mono">{s.studentId}</p>
          </div>
        </div>
      ),
    },
    { key: "studentId", header: "Student ID", sortable: true, render: (s) => <span className="font-mono text-xs">{s.studentId}</span> },
    { key: "department", header: "Dept", sortable: true },
    { key: "semester", header: "Sem", sortable: true },
    { key: "batch", header: "Batch", sortable: true },
    {
      key: "status", header: "Status", sortable: true,
      render: (s) => (
        <Badge variant={s.status === "active" ? "success" : s.status === "graduated" ? "info" : "muted"}>
          {s.status}
        </Badge>
      ),
    },
    {
      key: "summary.totalDue", header: "Due", sortable: false,
      render: (s) => <span className="font-semibold text-destructive">{formatMoney(s.summary?.totalDue)}</span>,
    },
    {
      key: "actions", header: "Actions", sortable: false,
      render: (s) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/students/${s._id}`)} title="View">
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(s)} title="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(s)} title="Delete" className="text-destructive hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader title="Students" description="Manage all students — add, edit, import & export." icon={Users}>
        <Button variant="outline" onClick={handleExport}>
          <Download className="h-4 w-4" /> Export
        </Button>
        <Button variant="outline" onClick={handleTemplate} title="Download Excel template for bulk import">
          <FileDown className="h-4 w-4" /> Template
        </Button>
        <label className="btn btn-outline cursor-pointer" title="Import filled template">
          <Upload className="h-4 w-4" /> Import
          <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport} />
        </label>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Student
        </Button>
      </PageHeader>

      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setShowFilters((s) => !s)}>
          <Filter className="h-4 w-4" /> Filters
        </Button>
        {Object.entries(appliedFilters).filter(([, v]) => v).map(([k, v]) => (
          <button
            key={k}
            onClick={() => { setAppliedFilters((f) => ({ ...f, [k]: "" })); setFilters((f) => ({ ...f, [k]: "" })); setPage(1); }}
            className="badge bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 capitalize"
          >
            {k}: {v} <X className="h-3 w-3 ml-1" />
          </button>
        ))}
        {selectedIds.length > 0 && (
          <Button
            variant="danger"
            size="sm"
            onClick={() => bulkDeleteMutation.mutate(selectedIds)}
            className="ml-auto"
          >
            <Trash2 className="h-4 w-4" /> Delete {selectedIds.length} selected
          </Button>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <Card className="p-4 animate-slide-up">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <Label>Search</Label>
              <Input value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} placeholder="Name, ID, email" />
            </div>
            <div>
              <Label>Department</Label>
              <Select value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}>
                <option value="">All</option>
                {deptOpts.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div>
              <Label>Semester</Label>
              <Select value={filters.semester} onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}>
                <option value="">All</option>
                {semOpts.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>Batch</Label>
              <Input value={filters.batch} onChange={(e) => setFilters((f) => ({ ...f, batch: e.target.value }))} placeholder="2024" />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
                <option value="">All</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <Button variant="ghost" onClick={handleClearFilters}>Clear</Button>
            <Button onClick={handleApplyFilters}>Apply Filters</Button>
          </div>
        </Card>
      )}

      <DataTable
        columns={columns}
        data={data?.items || []}
        loading={isLoading || isFetching}
        pagination={data?.pagination}
        onPageChange={setPage}
        onSearch={(v) => { setAppliedFilters((f) => ({ ...f, search: v })); setPage(1); }}
        searchPlaceholder="Search by name, ID, email..."
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        rowKey="_id"
        emptyState={<EmptyState icon={Users} title="No students found" description="Add your first student or adjust filters." />}
      />

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Student" : "Add Student"}
        description={editing ? `Editing ${editing.name}` : "Fill in the student details below."}
        className="max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Full Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rifat Islam" />
          </div>
          <div>
            <Label>Student ID *</Label>
            <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} disabled={!!editing} placeholder="e.g. CSE-68-001" />
          </div>
          <div>
            <Label>{editing ? "New Password (leave blank to keep)" : "Password"}</Label>
            <Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? "••••••" : "Auto: Bu@1234"} />
          </div>
          <div>
            <Label>Department *</Label>
            <Select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {deptOpts.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>Semester</Label>
            <Select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
              {SEMESTERS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div>
            <Label>Batch</Label>
            <Select value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })}>
              {!batchOptsFor(form.department).includes(form.batch) && form.batch && (
                <option value={form.batch}>{form.batch} (existing)</option>
              )}
              {batchOptsFor(form.department).map((b) => <option key={b} value={b}>{b}</option>)}
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editing ? "Save Changes" : "Create Student"}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete student?"
        description={`This will permanently delete ${confirmDelete?.name} (${confirmDelete?.studentId}). This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </PageContainer>
  );
}
