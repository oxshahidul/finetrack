import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Ban, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { masterService } from "../../services";
import { Button, Input, Label, Select, Modal, ConfirmDialog, Badge } from "../ui";
import { cn } from "../../utils";

const TITLES = {
  department: "Departments",
  semester: "Semesters",
  batch: "Batches",
  subject: "Subjects & Course Codes",
};

/**
 * Compact admin modal to add / edit / hide / delete dropdown options.
 * Props: type ("department" | "semester" | "batch" | "subject"), open, onClose
 */
export default function MasterManager({ type, open, onClose }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [department, setDepartment] = useState("");
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editCode, setEditCode] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["masters-admin"],
    queryFn: () => masterService.list({ all: "true" }),
    enabled: open,
  });
  const all = data?.masters || [];
  const items = all.filter((m) => m.type === type);
  const departments = all.filter((m) => m.type === "department" && m.isActive !== false);

  const invalidate = () => {
    queryClient.invalidateQueries(["masters-admin"]);
    queryClient.invalidateQueries(["masters"]);
  };

  const resetAdd = () => { setValue(""); setCode(""); setDepartment(""); };

  const addMutation = useMutation({
    mutationFn: masterService.create,
    onSuccess: () => { toast.success("Option added."); invalidate(); resetAdd(); },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => masterService.update(id, payload),
    onSuccess: () => { toast.success("Option updated."); invalidate(); setEditing(null); },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: masterService.remove,
    onSuccess: () => { toast.success("Option deleted."); invalidate(); setConfirmDelete(null); },
    onError: (err) => toast.error(err?.message || "Failed"),
  });

  const handleAdd = () => {
    if (!value.trim()) return toast.error("Value is required.");
    const payload = { type, value: value.trim() };
    if (type === "subject") {
      if (!code.trim()) return toast.error("Course code is required.");
      payload.code = code.trim();
      if (department) payload.department = department;
    }
    if (type === "batch" && department) payload.department = department;
    addMutation.mutate(payload);
  };

  const startEdit = (m) => {
    setEditing(m);
    setEditValue(m.value || "");
    setEditCode(m.code || "");
  };

  const handleEditSave = () => {
    if (!editValue.trim()) return toast.error("Value is required.");
    const payload = { value: editValue.trim() };
    if (type === "subject") payload.code = editCode.trim();
    updateMutation.mutate({ id: editing._id, payload });
  };

  const close = () => {
    setEditing(null);
    setConfirmDelete(null);
    resetAdd();
    onClose();
  };

  return (
    <>
      <Modal open={open} onClose={close} title={`Manage ${TITLES[type] || type}`} className="max-w-md">
        <div className="space-y-4">
          {/* Add form */}
          <div className="rounded-xl border border-dashed border-border p-3 space-y-3 bg-accent/30">
            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <Label>
                  {type === "subject" ? "Subject name *" : type === "batch" ? "Batch * (e.g. CSE-76)" : type === "semester" ? "Semester *" : "Department *"}
                </Label>
                <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Type and press Add" />
              </div>
              {type === "subject" && (
                <div className="space-y-1.5">
                  <Label>Course code *</Label>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CSE-401" />
                </div>
              )}
              {(type === "subject" || type === "batch") && (
                <div className="space-y-1.5">
                  <Label>Department {type === "subject" ? "(optional)" : ""}</Label>
                  <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                    <option value="">— Any / all —</option>
                    {departments.map((d) => <option key={d._id} value={d.value}>{d.value}</option>)}
                  </Select>
                </div>
              )}
            </div>
            <Button size="sm" onClick={handleAdd} disabled={addMutation.isPending}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add
            </Button>
          </div>

          {/* List */}
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No options yet — add the first one above.</p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border overflow-hidden max-h-[260px] overflow-y-auto">
              {items.map((m) => (
                <div key={m._id} className={cn("px-3 py-2", m.isActive === false && "opacity-60 bg-accent/30")}>
                  {editing?._id === m._id ? (
                    <div className="space-y-2">
                      <Input value={editValue} onChange={(e) => setEditValue(e.target.value)} />
                      {type === "subject" && (
                        <Input value={editCode} onChange={(e) => setEditCode(e.target.value)} placeholder="Course code" />
                      )}
                      <div className="flex gap-1.5">
                        <Button size="sm" onClick={handleEditSave} disabled={updateMutation.isPending}>Save</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {m.value}
                          {type === "subject" && m.code && (
                            <span className="ml-2 font-mono text-xs text-primary bg-primary/10 rounded px-1.5 py-0.5">{m.code}</span>
                          )}
                        </p>
                        {!!m.department && <p className="text-xs text-muted-foreground">{m.department}</p>}
                      </div>
                      {m.isActive === false && <Badge variant="muted">Hidden</Badge>}
                      <div className="flex gap-0.5">
                        <Button
                          variant="ghost" size="icon" title={m.isActive !== false ? "Hide" : "Show"}
                          onClick={() => updateMutation.mutate({ id: m._id, payload: { isActive: !(m.isActive !== false) } })}
                        >
                          {m.isActive !== false
                            ? <Ban className="h-3.5 w-3.5 text-amber-600" />
                            : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        </Button>
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => startEdit(m)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Delete" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(m)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete option?"
        description={`"${confirmDelete?.value}" will be removed from dropdowns. Existing records keep it as plain text.`}
        confirmLabel="Delete"
      />
    </>
  );
}
