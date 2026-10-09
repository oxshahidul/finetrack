import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardCheck, Users, Check, X, Star, Eye, Trash2, Pencil,
  UserCheck, UserX, Sparkles, FileCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { attendanceService, studentService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import {
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label,
  Select, Modal, ConfirmDialog, Badge, EmptyState, Avatar,
} from "../../components/ui";
import { formatDate } from "../../utils";
import { cn } from "../../utils";

const SHEET_TYPES = [
  { value: "class", label: "Regular Class", absentPenalty: "Chocolate", absentUnit: "chocolate(s)" },
  { value: "class_test", label: "Class Test", absentPenalty: "Kacchi", absentUnit: "kacchi(s)" },
  { value: "lab", label: "Lab", absentPenalty: "Money (৳2666.66)", absentUnit: "lab fine(s)" },
  { value: "presentation", label: "Presentation", absentPenalty: "Presentation Fee (৳200)", absentUnit: "presentation fee(s)" },
];

const typeLabel = (v) => SHEET_TYPES.find((t) => t.value === v)?.label || v;
const absentPenaltyLabel = (v) => SHEET_TYPES.find((t) => t.value === v)?.absentPenalty || "";

const emptySetup = () => ({
  date: new Date().toISOString().slice(0, 10),
  type: "class",
  department: "",
  semester: "",
  batch: "",
  subject: "",
  course: "",
  remarks: "",
});

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [setup, setSetup] = useState(emptySetup);
  const [editingId, setEditingId] = useState(null);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [marks, setMarks] = useState({});
  const [viewing, setViewing] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");

  const set = (k, v) => setSetup((s) => ({ ...s, [k]: v }));

  const { data: sheetsData, isLoading } = useQuery({
    queryKey: ["attendance-sheets", statusFilter],
    queryFn: () => attendanceService.list({ limit: 20, ...(statusFilter ? { status: statusFilter } : {}) }),
  });
  const sheets = sheetsData?.items || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries(["attendance-sheets"]);
    queryClient.invalidateQueries(["penalties"]);
    queryClient.invalidateQueries(["students"]);
    queryClient.invalidateQueries(["teacher-dashboard"]);
  };

  // ---------- Roster ----------
  const loadRoster = async (filterOverride, silent = false) => {
    const f = filterOverride || setup;
    setRosterLoading(true);
    try {
      const params = { limit: 100, status: "active" };
      if (f.department) params.department = f.department;
      if (f.semester) params.semester = f.semester;
      if (f.batch) params.batch = f.batch;
      const data = await studentService.list(params);
      let items = data?.items || [];
      // Client-side fallback filter in case the API ignores a param
      if (f.department) items = items.filter((s) => s.department?.toLowerCase() === String(f.department).toLowerCase());
      if (f.semester) items = items.filter((s) => String(s.semester) === String(f.semester));
      if (f.batch) items = items.filter((s) => s.batch === f.batch);
      if (items.length === 0) {
        if (!silent) toast.error("No active students found. Try clearing Department / Semester / Batch.");
        setRoster([]);
        setMarks({});
        return;
      }
      setRoster(items);
      const initial = {};
      items.forEach((s) => { initial[s._id] = { status: "P", aPlus: false }; });
      setMarks(initial);
      if (!silent) toast.success(`${items.length} students loaded.`);
    } catch (err) {
      if (!silent) toast.error(err?.message || "Failed to load roster.");
    } finally {
      setRosterLoading(false);
    }
  };

  // Auto-load all active students when the page opens
  useEffect(() => {
    loadRoster(emptySetup(), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const vals = Object.values(marks);
    return {
      total: vals.length,
      present: vals.filter((m) => m.status === "P").length,
      absent: vals.filter((m) => m.status === "A").length,
      aPlus: vals.filter((m) => m.aPlus).length,
    };
  }, [marks]);

  const markAll = (status) => {
    const next = {};
    Object.keys(marks).forEach((id) => { next[id] = { ...marks[id], status }; });
    setMarks(next);
  };

  const toggleStatus = (id) => {
    setMarks((m) => ({ ...m, [id]: { ...m[id], status: m[id].status === "P" ? "A" : "P" } }));
  };

  const toggleAPlus = (id) => {
    setMarks((m) => ({ ...m, [id]: { ...m[id], aPlus: !m[id].aPlus } }));
  };

  // ---------- Mutations ----------
  const saveMutation = useMutation({
    mutationFn: (payload) => (editingId ? attendanceService.update(editingId, payload) : attendanceService.create(payload)),
    onSuccess: () => {
      toast.success(editingId ? "Draft updated." : "Attendance draft saved.");
      invalidateAll();
      resetForm();
    },
    onError: (err) => toast.error(err?.message || "Failed to save draft."),
  });

  const confirmMutation = useMutation({
    mutationFn: attendanceService.confirm,
    onSuccess: (res) => {
      toast.success(res?.message || "Sheet confirmed.");
      invalidateAll();
      setConfirming(null);
      setViewing(null);
    },
    onError: (err) => toast.error(err?.message || "Failed to confirm sheet."),
  });

  const deleteMutation = useMutation({
    mutationFn: attendanceService.remove,
    onSuccess: (res) => {
      toast.success(res?.message || "Sheet deleted.");
      invalidateAll();
      setDeleting(null);
    },
    onError: (err) => toast.error(err?.message || "Failed to delete sheet."),
  });

  const resetForm = () => {
    setSetup(emptySetup());
    setEditingId(null);
    setRoster([]);
    setMarks({});
  };

  const handleSaveDraft = () => {
    if (roster.length === 0) return toast.error("Load a roster first.");
    saveMutation.mutate({
      ...setup,
      semester: setup.semester === "" ? undefined : Number(setup.semester),
      marks: roster.map((s) => ({ student: s._id, ...marks[s._id] })),
    });
  };

  const openDetail = async (sheet) => {
    try {
      const full = await attendanceService.get(sheet._id);
      setViewing(full);
    } catch (err) {
      toast.error(err?.message || "Failed to load sheet.");
    }
  };

  const editDraft = async (sheet) => {
    try {
      const full = await attendanceService.get(sheet._id);
      setSetup({
        date: new Date(full.date).toISOString().slice(0, 10),
        type: full.type,
        department: full.department || "",
        semester: full.semester ?? "",
        batch: full.batch || "",
        subject: full.subject || "",
        course: full.course || "",
        remarks: full.remarks || "",
      });
      setEditingId(full._id);
      const students = full.marks.map((m) => m.student).filter(Boolean);
      setRoster(students);
      const restored = {};
      full.marks.forEach((m) => {
        const id = m.student?._id || m.student;
        restored[id] = { status: m.status, aPlus: m.aPlus };
      });
      setMarks(restored);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err?.message || "Failed to load sheet.");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Attendance"
        description="Take attendance per class, class test, lab or presentation — then confirm to generate penalties."
        action={
          <Button variant="outline" onClick={resetForm}>
            <X className="h-4 w-4 mr-1" /> Reset
          </Button>
        }
      />

      {/* ---- New / edit sheet ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5" />
            {editingId ? "Edit Draft Sheet" : "New Attendance Sheet"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={setup.date} onChange={(e) => set("date", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={setup.type} onChange={(e) => set("type", e.target.value)}>
                {SHEET_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Input placeholder="e.g. CSE" value={setup.department} onChange={(e) => set("department", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Semester</Label>
                <Input type="number" min="1" max="12" placeholder="3" value={setup.semester} onChange={(e) => set("semester", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Batch</Label>
                <Input placeholder="2022" value={setup.batch} onChange={(e) => set("batch", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input placeholder="e.g. Programming" value={setup.subject} onChange={(e) => set("subject", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Course</Label>
              <Input placeholder="e.g. CSE-201" value={setup.course} onChange={(e) => set("course", e.target.value)} />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>Remarks (optional)</Label>
              <Input placeholder="Any note for this session" value={setup.remarks} onChange={(e) => set("remarks", e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => loadRoster()} disabled={rosterLoading} variant="outline">
              <Users className="h-4 w-4 mr-1" /> {rosterLoading ? "Loading..." : "Load Roster"}
            </Button>
            {(setup.department || setup.semester || setup.batch) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const cleared = { ...setup, department: "", semester: "", batch: "" };
                  setSetup(cleared);
                  loadRoster(cleared);
                }}
              >
                Clear filters & reload all
              </Button>
            )}
            {roster.length > 0 && (
              <>
                <Button onClick={() => markAll("P")} variant="outline" size="sm">All Present</Button>
                <Button onClick={() => markAll("A")} variant="outline" size="sm">All Absent</Button>
              </>
            )}
          </div>

          {roster.length > 0 ? (
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="flex flex-wrap gap-2 px-4 py-3 bg-accent/50 text-sm">
                <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" /> Total: <b>{counts.total}</b></span>
                <span className="inline-flex items-center gap-1 text-emerald-600"><UserCheck className="h-4 w-4" /> P: <b>{counts.present}</b></span>
                <span className="inline-flex items-center gap-1 text-destructive"><UserX className="h-4 w-4" /> A: <b>{counts.absent}</b></span>
                <span className="inline-flex items-center gap-1 text-amber-600"><Star className="h-4 w-4" /> A+: <b>{counts.aPlus}</b></span>
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y divide-border">
                {roster.map((s) => {
                  const m = marks[s._id] || { status: "P", aPlus: false };
                  return (
                    <div key={s._id} className="flex items-center gap-3 px-4 py-2.5">
                      <Avatar name={s.name} src={s.photo} className="h-9 w-9 text-xs shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.studentId} · {s.department} · Sem {s.semester}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAPlus(s._id)}
                        title="Mark A+"
                        className={cn(
                          "rounded-lg p-2 border transition-colors",
                          m.aPlus
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-600"
                            : "border-border text-muted-foreground hover:text-amber-600"
                        )}
                      >
                        <Star className={cn("h-4 w-4", m.aPlus && "fill-current")} />
                      </button>
                      <div className="grid grid-cols-2 rounded-lg border border-border overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() => m.status !== "P" && toggleStatus(s._id)}
                          className={cn(
                            "px-3 py-1.5 text-sm font-semibold transition-colors",
                            m.status === "P" ? "bg-emerald-500 text-white" : "text-muted-foreground hover:bg-accent"
                          )}
                        >
                          P
                        </button>
                        <button
                          type="button"
                          onClick={() => m.status !== "A" && toggleStatus(s._id)}
                          className={cn(
                            "px-3 py-1.5 text-sm font-semibold transition-colors",
                            m.status === "A" ? "bg-destructive text-white" : "text-muted-foreground hover:bg-accent"
                          )}
                        >
                          A
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="px-4 py-3 border-t border-border flex flex-wrap items-center gap-2">
                <Button onClick={handleSaveDraft} disabled={saveMutation.isPending}>
                  <FileCheck className="h-4 w-4 mr-1" />
                  {saveMutation.isPending ? "Saving..." : editingId ? "Update Draft" : "Save as Draft"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Draft only — penalties are generated after you review &amp; confirm below.
                </p>
              </div>
            </div>
          ) : (
            !rosterLoading && (
              <div className="rounded-xl border border-dashed border-border p-6 text-center">
                <Users className="h-6 w-6 mx-auto text-muted-foreground" />
                <p className="text-sm font-medium mt-2">No students in the roster</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Clear Department / Semester / Batch above and click “Load Roster”.
                </p>
              </div>
            )
          )}
        </CardContent>
      </Card>

      {/* ---- Sheet history ---- */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Saved Sheets</CardTitle>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="confirmed">Confirmed</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading sheets...</p>
          ) : sheets.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No attendance sheets yet" description="Take your first attendance above." />
          ) : (
            <div className="space-y-2">
              {sheets.map((s) => (
                <div key={s._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-4 py-3">
                  <div className="flex-1 min-w-[180px]">
                    <p className="text-sm font-semibold">{typeLabel(s.type)} · {formatDate(s.date)}</p>
                    <p className="text-xs text-muted-foreground">
                      {[s.subject, s.course, s.department, s.semester ? `Sem ${s.semester}` : "", s.batch].filter(Boolean).join(" · ") || "—"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <span className="text-emerald-600 font-medium">{s.presentCount} P</span>
                      {" · "}<span className="text-destructive font-medium">{s.absentCount} A</span>
                      {" · "}<span className="text-amber-600 font-medium">{s.aPlusCount} A+</span>
                      {" · by "}{s.teacherName || s.createdBy?.name || "—"}
                    </p>
                  </div>
                  <Badge variant={s.status === "confirmed" ? "success" : "warning"}>
                    {s.status === "confirmed" ? "Confirmed" : "Draft"}
                  </Badge>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => openDetail(s)}>
                      <Eye className="h-3.5 w-3.5 mr-1" /> View
                    </Button>
                    {s.status === "draft" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => editDraft(s)}>
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                        </Button>
                        <Button size="sm" onClick={() => setConfirming(s)}>
                          <Check className="h-3.5 w-3.5 mr-1" /> Confirm
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="danger" onClick={() => setDeleting(s)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---- Detail / confirm modal ---- */}
      <Modal open={!!viewing || !!confirming} onClose={() => { setViewing(null); setConfirming(null); }} title="Attendance Sheet" className="max-w-2xl">
        {(viewing || confirming) && (
          <SheetDetail
            sheet={viewing || confirming}
            confirming={confirmMutation.isPending}
            doConfirm={() => confirmMutation.mutate((viewing || confirming)._id)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting?.status === "confirmed" ? "Void confirmed sheet?" : "Delete draft?"}
        description={
          deleting?.status === "confirmed"
            ? `This will void the sheet and reverse ${deleting?.penalties?.length || 0} generated penalties. Continue?`
            : "This draft has no penalties yet. Delete it?"
        }
        confirmLabel={deleting?.status === "confirmed" ? "Void Sheet" : "Delete"}
        onConfirm={() => deleteMutation.mutate(deleting._id)}
      />
    </PageContainer>
  );
}

function SheetDetail({ sheet, confirming, doConfirm }) {
  const [full, setFull] = useState(sheet.marks ? sheet : null);
  const [loading, setLoading] = useState(!sheet.marks);

  useEffect(() => {
    if (!sheet.marks) {
      attendanceService.get(sheet._id).then((s) => { setFull(s); setLoading(false); }).catch(() => setLoading(false));
    }
  }, [sheet._id]);

  if (loading || !full) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const list = full.marks || [];
  const absent = list.filter((m) => m.status === "A");
  const aPlus = list.filter((m) => m.aPlus);

  return (
    <div className="space-y-4">
      <div className="text-sm">
        <p className="font-semibold">{typeLabel(full.type)} · {formatDate(full.date)}</p>
        <p className="text-muted-foreground text-xs">
          {[full.subject, full.course, full.department, full.batch].filter(Boolean).join(" · ")}
        </p>
      </div>

      {full.status === "draft" ? (
        <div className="rounded-xl border border-dashed border-border bg-accent/40 p-4 text-sm space-y-1.5">
          <p className="font-semibold flex items-center gap-1.5"><Sparkles className="h-4 w-4" /> Confirming will generate:</p>
          <p>• {absent.length} absent → <b>{absentPenaltyLabel(full.type)}</b></p>
          <p>• {aPlus.length} A+ tick(s) → <b>Ducks</b></p>
          {absent.length === 0 && aPlus.length === 0 && (
            <p className="text-muted-foreground">Everyone present, no A+ — confirming just closes the sheet.</p>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Confirmed{full.confirmedAt ? ` on ${formatDate(full.confirmedAt)}` : ""} · {full.penalties?.length || 0} penalties generated.
        </p>
      )}

      <div className="max-h-[300px] overflow-y-auto divide-y divide-border rounded-xl border border-border">
        {list.map((m, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-2 text-sm">
            <span className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
              m.status === "P" ? "bg-emerald-500/15 text-emerald-600" : "bg-destructive/10 text-destructive"
            )}>
              {m.status}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{m.studentName || m.student?.name}</p>
              <p className="text-xs text-muted-foreground">{m.studentIdNo || m.student?.studentId}</p>
            </div>
            {m.aPlus && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                <Star className="h-3.5 w-3.5 fill-current" /> A+
              </span>
            )}
          </div>
        ))}
      </div>

      {full.status === "draft" && (
        <div className="flex justify-end gap-2">
          <Button onClick={doConfirm} disabled={confirming}>
            {confirming ? "Confirming..." : "Confirm & Generate Penalties"}
          </Button>
        </div>
      )}
    </div>
  );
}
