import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Plus, Trash2, Pin, Megaphone, AlertCircle, CheckCircle2, Info } from "lucide-react";
import toast from "react-hot-toast";
import { noticeService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea, Modal, ConfirmDialog, Badge, EmptyState, Avatar, Skeleton } from "../../components/ui";
import { formatDateTime, timeAgo, cn } from "../../utils";

const TYPE_META = {
  announcement: { label: "Announcement", icon: Megaphone, variant: "info" },
  fine_added: { label: "Fine Added", icon: AlertCircle, variant: "danger" },
  payment_updated: { label: "Payment", icon: CheckCircle2, variant: "success" },
  fine_removed: { label: "Fine Removed", icon: Info, variant: "warning" },
  general: { label: "General", icon: Bell, variant: "muted" },
};

export default function NoticesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [form, setForm] = useState({
    title: "", body: "", type: "announcement", audience: "all",
    targetDepartment: "", targetSemester: "", targetBatch: "", isPinned: false,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["notices"],
    queryFn: () => noticeService.list({ limit: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: noticeService.create,
    onSuccess: () => {
      toast.success("Notice published.");
      queryClient.invalidateQueries(["notices"]);
      setModalOpen(false);
      setForm({ title: "", body: "", type: "announcement", audience: "all", targetDepartment: "", targetSemester: "", targetBatch: "", isPinned: false });
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: noticeService.remove,
    onSuccess: () => {
      toast.success("Notice deleted.");
      queryClient.invalidateQueries(["notices"]);
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteAllMutation = useMutation({
    mutationFn: noticeService.removeAll,
    onSuccess: (res) => {
      toast.success(`${res?.data?.deleted ?? 0} notice(s) deleted.`);
      queryClient.invalidateQueries(["notices"]);
      setConfirmDeleteAll(false);
    },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const handleSave = () => {
    if (!form.title || !form.body) { toast.error("Title and body are required."); return; }
    createMutation.mutate(form);
  };

  return (
    <PageContainer>
      <PageHeader title="Notices & Announcements" description="Send notices to students. They'll see them in their dashboard." icon={Bell}>
        <div className="flex gap-2">
          {(data?.items || []).length > 0 && (
            <Button variant="destructive" onClick={() => setConfirmDeleteAll(true)}>
              <Trash2 className="h-4 w-4" /> Delete All
            </Button>
          )}
          <Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> New Notice</Button>
        </div>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle>Published Notices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
          ) : (data?.items || []).length === 0 ? (
            <EmptyState icon={Bell} title="No notices yet" description="Publish your first announcement to students." />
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
                        <Badge variant="muted">{n.audience}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{n.body}</p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Avatar name={n.sentBy?.name || "T"} className="h-5 w-5 text-[10px]" />
                          <span>{n.sentBy?.name || "—"}</span>
                          <span>•</span>
                          <span>{formatDateTime(n.createdAt)}</span>
                          <span>•</span>
                          <span>{timeAgo(n.createdAt)}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setConfirmDelete(n)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Notice" className="max-w-xl">
        <div className="space-y-4">
          <div>
            <Label>Title *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Mid-term presentation schedule" />
          </div>
          <div>
            <Label>Body *</Label>
            <Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write your announcement..." className="min-h-[120px]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>Audience</Label>
              <Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="all">All Students</option>
                <option value="student">Specific Student</option>
                <option value="department">Department</option>
                <option value="semester">Semester</option>
                <option value="batch">Batch</option>
              </Select>
            </div>
            {form.audience === "department" && (
              <div>
                <Label>Department</Label>
                <Input value={form.targetDepartment} onChange={(e) => setForm({ ...form, targetDepartment: e.target.value })} />
              </div>
            )}
            {form.audience === "semester" && (
              <div>
                <Label>Semester</Label>
                <Input type="number" value={form.targetSemester} onChange={(e) => setForm({ ...form, targetSemester: e.target.value })} />
              </div>
            )}
            {form.audience === "batch" && (
              <div>
                <Label>Batch</Label>
                <Input value={form.targetBatch} onChange={(e) => setForm({ ...form, targetBatch: e.target.value })} />
              </div>
            )}
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} className="h-4 w-4 accent-primary" />
                Pin to top
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending}>Publish</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete notice?"
        description="This notice will be permanently removed."
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={confirmDeleteAll}
        onClose={() => setConfirmDeleteAll(false)}
        onConfirm={() => deleteAllMutation.mutate()}
        title="Delete all notices?"
        description="Every notice will be permanently removed. This cannot be undone."
        confirmLabel="Delete All"
      />
    </PageContainer>
  );
}
