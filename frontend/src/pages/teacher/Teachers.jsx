import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  UserCog, Plus, Pencil, Trash2, Search, ShieldCheck, User, Ban, CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";
import { teacherService } from "../../services";
import { useAuth } from "../../context/AuthContext";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import {
  Button, Card, CardContent, Input, Label, Select, Modal,
  ConfirmDialog, Avatar, Badge, EmptyState,
} from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDate } from "../../utils";

const DEPARTMENTS = ["Administration", "CSE", "EEE", "BBA", "English", "Civil", "Mechanical", "Architecture"];
const ROLES = ["teacher", "admin"];

const emptyForm = {
  name: "", email: "", password: "", phone: "",
  department: "CSE", designation: "Lecturer",
  role: "teacher", isActive: true,
};

export default function TeachersPage() {
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const queryParams = useMemo(() => ({ page, limit: 10, search: appliedSearch }), [page, appliedSearch]);

  const { data, isLoading } = useQuery({
    queryKey: ["teachers", queryParams],
    queryFn: () => teacherService.list(queryParams),
    keepPreviousData: true,
  });

  const invalidate = () => queryClient.invalidateQueries(["teachers"]);

  const createMutation = useMutation({
    mutationFn: teacherService.create,
    onSuccess: (teacher) => {
      const pwd = form.password || "Teacher@123";
      toast.success(`Account created for ${teacher.name}. Login — Email: ${teacher.email} / Password: ${pwd}`, { duration: 7000 });
      invalidate();
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || "Create failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => teacherService.update(id, payload),
    onSuccess: () => {
      toast.success("Account updated.");
      invalidate();
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(err?.message || "Update failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: teacherService.remove,
    onSuccess: () => {
      toast.success("Account deleted.");
      invalidate();
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err?.message || "Delete failed"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }) => teacherService.update(id, { isActive }),
    onSuccess: (_, v) => {
      toast.success(v.isActive ? "Account activated." : "Account deactivated.");
      invalidate();
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name || "",
      email: t.email || "",
      password: "",
      phone: t.phone || "",
      department: t.department || "CSE",
      designation: t.designation || "Lecturer",
      role: t.role || "teacher",
      isActive: t.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.email) {
      toast.error("Name and Email are required.");
      return;
    }
    if (editing) {
      const payload = { ...form };
      delete payload.email;
      if (!payload.password) delete payload.password;
      updateMutation.mutate({ id: editing._id, payload });
    } else {
      createMutation.mutate(form);
    }
  };

  const columns = [
    {
      key: "name", header: "Account", sortable: false,
      render: (t) => (
        <div className="flex items-center gap-3">
          <Avatar name={t.name} src={t.photo} className="h-9 w-9 text-xs" />
          <div>
            <p className="font-medium">{t.name} {t._id === me?._id && <span className="text-xs text-muted-foreground">(you)</span>}</p>
            <p className="text-xs text-muted-foreground">{t.email}</p>
          </div>
        </div>
      ),
    },
    { key: "department", header: "Dept", sortable: false },
    { key: "designation", header: "Designation", sortable: false },
    {
      key: "role", header: "Access", sortable: false,
      render: (t) => (
        <Badge variant={t.role === "admin" ? "info" : "muted"}>
          {t.role === "admin" ? <><ShieldCheck className="h-3 w-3 mr-0.5" /> Admin</> : <><User className="h-3 w-3 mr-0.5" /> Teacher</>}
        </Badge>
      ),
    },
    {
      key: "isActive", header: "Status", sortable: false,
      render: (t) => (
        <Badge variant={t.isActive !== false ? "success" : "danger"}>
          {t.isActive !== false ? "Active" : "Disabled"}
        </Badge>
      ),
    },
    {
      key: "lastLogin", header: "Last Login", sortable: false,
      render: (t) => <span className="text-xs text-muted-foreground">{t.lastLogin ? formatDate(t.lastLogin) : "Never"}</span>,
    },
    {
      key: "actions", header: "Actions", sortable: false,
      render: (t) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(t)} title="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          {t._id !== me?._id && (
            <>
              <Button
                variant="ghost" size="icon"
                title={t.isActive !== false ? "Disable access" : "Enable access"}
                onClick={() => toggleActiveMutation.mutate({ id: t._id, isActive: !(t.isActive !== false) })}
              >
                {t.isActive !== false ? <Ban className="h-4 w-4 text-amber-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(t)} title="Delete" className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader title="Teachers & Access" description="Create teacher / admin accounts and manage system access." icon={UserCog}>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Teacher
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="pt-5">
          <div className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name, email, department…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { setAppliedSearch(search); setPage(1); } }}
                className="pl-9"
              />
            </div>
            <Button variant="outline" onClick={() => { setAppliedSearch(search); setPage(1); }}>Search</Button>
          </div>
          <DataTable
            columns={columns}
            data={data?.items || []}
            loading={isLoading}
            pagination={data?.pagination}
            onPageChange={setPage}
            rowKey="_id"
            emptyState={<EmptyState icon={UserCog} title="No accounts found" description="Add your first teacher account." />}
          />
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Account" : "Add Teacher"}
        description={editing ? `Editing ${editing.name}` : "Create a login for a teacher or admin."}
        className="max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Full Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Dr. Rahman" />
          </div>
          <div>
            <Label>Email (login ID) *</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editing} placeholder="name@finetrack.edu" />
          </div>
          <div>
            <Label>{editing ? "New Password (blank = keep)" : "Password"}</Label>
            <Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? "••••••" : "Auto: Teacher@123"} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <Label>Designation</Label>
            <Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Lecturer" />
          </div>
          <div>
            <Label>Department</Label>
            <Select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>System Access *</Label>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{r === "admin" ? "Admin (full access)" : "Teacher"}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              type="checkbox"
              id="t-active"
              className="h-4 w-4 rounded border-border accent-primary"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <Label htmlFor="t-active">Account active (can log in)</Label>
          </div>
          {!editing && (
            <p className="sm:col-span-2 text-xs text-muted-foreground rounded-lg bg-accent/50 border border-border px-3 py-2">
              The teacher logs in from the <b>Teacher / Admin</b> tab with this email and password.
              Share the credentials after creating the account.
            </p>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editing ? "Save Changes" : "Create Account"}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete account?"
        description={`This will permanently remove ${confirmDelete?.name} (${confirmDelete?.email}). Their past penalties stay, but they can no longer log in.`}
        confirmLabel="Delete"
      />
    </PageContainer>
  );
}
