import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardCheck, Users, Check, Star, Eye, Trash2, Pencil,
  UserCheck, UserX, Sparkles, FileCheck, Search, RotateCcw,
  BookOpen, ClipboardList, FlaskConical, Presentation, Eraser, Settings2,
} from "lucide-react";
import toast from "react-hot-toast";
import { attendanceService, studentService } from "../../services";
import { useMasters } from "../../hooks/useMasters";
import { useAuth } from "../../context/AuthContext";
import MasterManager from "../../components/common/MasterManager";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import {
  Button, Card, CardContent, CardHeader, CardTitle, Input, Label,
  Select, Modal, ConfirmDialog, Badge, EmptyState, Avatar,
} from "../../components/ui";
import { formatDate } from "../../utils";
import { cn } from "../../utils";

const SHEET_TYPES = [
  { value: "class", label: "Regular Class", icon: BookOpen, hint: "Absent → Chocolate", penalty: "Chocolate" },
  { value: "class_test", label: "Class Test", icon: ClipboardList, hint: "Absent → Kacchi", penalty: "Kacchi" },
  { value: "lab", label: "Lab", icon: FlaskConical, hint: "Absent → ৳2666.66", penalty: "Money (৳2666.66)" },
  { value: "presentation", label: "Presentation", icon: Presentation, hint: "Compulsory · Absent → ৳200 fee", penalty: "Presentation Fee (৳200)" },
];

const typeLabel = (v) => SHEET_TYPES.find((t) => t.value === v)?.label || v;
const absentPenaltyLabel = (v) => SHEET_TYPES.find((t) => t.value === v)?.penalty || "";
const typeIcon = (v) => SHEET_TYPES.find((t) => t.value === v)?.icon || ClipboardCheck;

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

// Label with an optional admin gear button to manage that dropdown's options inline
function ManageLabel({ children, title, onManage, show }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label>{children}</Label>
      {show && (
        <button
          type="button"
          title={title}
          onClick={onManage}
          className="rounded-md p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [managing, setManaging] = useState(null);
  const [setup, setSetup] = useState(emptySetup);
  const [editingId, setEditingId] = useState(null);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [marks, setMarks] = useState({});
  const [search, setSearch] = useState("");
  const [markFilter, setMarkFilter] = useState("all");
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

  // Dropdown options: admin-managed masters with fallbacks
  const { departments, semesters, batchesByDept, subjectsByDept } = useMasters();
  const batchOpts = batchesByDept(setup.department);
  const subjectOpts = subjectsByDept(setup.department);
  const courseCodes = [...new Set(subjectOpts.map((o) => o.code).filter(Boolean))];

  const pickSubject = (name) => {
    set("subject", name);
    const match = subjectOpts.find((o) => o.value === name);
    if (match?.code) set("course", match.code);
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries(["attendance-sheets"]);
    queryClient.invalidateQueries(["penalties"]);
    queryClient.invalidateQueries(["students"]);
    queryClient.invalidateQueries(["students-all"]);
    queryClient.invalidateQueries(["teacher-dashboard"]);
  };

  // ---------- Roster ----------
  const loadRoster = async (filterOverride, silent = false) => {
    const f = filterOverride || setup;
    setRosterLoading(true);
    try {
      // First-to-last: import/add order (createdAt asc), not newest-first
      const params = { limit: 100, status: "active", sortBy: "createdAt", sortOrder: "asc" };
      if (f.department) params.department = f.department;
      if (f.semester) params.semester = f.semester;
      if (f.batch) params.batch = f.batch;
      const data = await studentService.list(params);
      let items = data?.items || [];
      if (f.department) items = items.filter((s) => s.department?.toLowerCase() === String(f.department).toLowerCase());
      if (f.semester) items = items.filter((s) => String(s.semester) === String(f.semester));
      if (f.batch) items = items.filter((s) => s.batch === f.batch);
      if (items.length === 0) {
        if (!silent) toast.error("No active students found. Try clearing the filters.");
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

  const visibleRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((s) => {
      const m = marks[s._id] || { status: "P", aPlus: false };
      if (markFilter === "P" && m.status !== "P") return false;
      if (markFilter === "A" && m.status !== "A") return false;
      if (markFilter === "aplus" && !m.aPlus) return false;
      if (!q) return true;
      return (
        s.name?.toLowerCase().includes(q) ||
        s.studentId?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
      );
    });
  }, [roster, marks, search, markFilter]);

  const markAll = (status) => {
    const next = {};
    Object.keys(marks).forEach((id) => { next[id] = { ...marks[id], status }; });
    setMarks(next);
  };

  const clearAPlus = () => {
    const next = {};
    Object.keys(marks).forEach((id) => { next[id] = { ...marks[id], aPlus: false }; });
    setMarks(next);
  };

  const setStatus = (id, status) => {
    setMarks((m) => ({ ...m, [id]: { ...m[id], status } }));
  };

  const toggleAPlus = (id) => {
    setMarks((m) => ({ ...m, [id]: { ...m[id], aPlus: !m[id].aPlus } }));
  };

  // ---------- Mutations ----------
  const saveMutation = useMutation({
    mutationFn: (payload) => (editingId ? attendanceService.update(editingId, payload) : attendanceService.create(payload)),
    onSuccess: () => {
      toast.success(editingId ? "Draft updated." : "Attendance draft saved as draft. Review it below to confirm.");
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
    setSearch("");
    setMarkFilter("all");
    loadRoster(emptySetup(), true);
  };

  const clearFilters = () => {
    const cleared = { ...setup, department: "", semester: "", batch: "" };
    setSetup(cleared);
    loadRoster(cleared);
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
      setSearch("");
      setMarkFilter("all");
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Draft loaded — edit marks and save again.");
    } catch (err) {
      toast.error(err?.message || "Failed to load sheet.");
    }
  };

  const hasFilters = setup.department || setup.semester || setup.batch;

  return (
    <PageContainer>
      <PageHeader
        title="Attendance"
        description="Take attendance, save as draft, then review & confirm to generate penalties."
        icon={ClipboardCheck}
      >
        <Button variant="outline" size="sm" onClick={resetForm}>
          <RotateCcw className="h-4 w-4 mr-1" /> New Sheet
        </Button>
      </PageHeader>

      {/* ---- Step 1: setup ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">1</span>
            Session Details {editingId && <Badge variant="warning">Editing draft</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Type + Date row — dropdown + calendar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Session type</Label>
              <Select value={setup.type} onChange={(e) => set("type", e.target.value)}>
                {SHEET_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label} — {t.penalty}</option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                {SHEET_TYPES.find((t) => t.value === setup.type)?.hint}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={setup.date}
                onChange={(e) => set("date", e.target.value)}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">📅 Click the calendar icon to pick a date.</p>
            </div>
          </div>

          {/* Filters + subject */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <ManageLabel show={isAdmin} title="Add / edit departments" onManage={() => setManaging("department")}>
                Department
              </ManageLabel>
              <Select value={setup.department} onChange={(e) => { const d = e.target.value; setSetup((s) => ({ ...s, department: d, batch: "" })); }}>
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <ManageLabel show={isAdmin} title="Add / edit semesters" onManage={() => setManaging("semester")}>
                Semester
              </ManageLabel>
              <Select value={setup.semester} onChange={(e) => set("semester", e.target.value)}>
                <option value="">All semesters</option>
                {semesters.map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <ManageLabel show={isAdmin} title="Add / edit batches" onManage={() => setManaging("batch")}>
                Batch
              </ManageLabel>
              <Select value={setup.batch} onChange={(e) => set("batch", e.target.value)}>
                <option value="">All batches</option>
                {!batchOpts.includes(setup.batch) && setup.batch && (
                  <option value={setup.batch}>{setup.batch} (existing)</option>
                )}
                {batchOpts.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <ManageLabel show={isAdmin} title="Add / edit subjects & course codes" onManage={() => setManaging("subject")}>
                Subject name
              </ManageLabel>
              <Input
                placeholder="e.g. Data Structures"
                value={setup.subject}
                onChange={(e) => pickSubject(e.target.value)}
                list="attendance-subjects"
              />
              <datalist id="attendance-subjects">
                {subjectOpts.map((o) => (
                  <option key={o.value} value={o.value}>{o.code ? `${o.value} (${o.code})` : o.value}</option>
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <ManageLabel show={isAdmin} title="Add / edit subjects & course codes" onManage={() => setManaging("subject")}>
                Course code
              </ManageLabel>
              <Input
                placeholder="e.g. CSE-201"
                value={setup.course}
                onChange={(e) => set("course", e.target.value)}
                list="attendance-courses"
              />
              <datalist id="attendance-courses">
                {courseCodes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Remarks <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input placeholder="Any note for this session" value={setup.remarks} onChange={(e) => set("remarks", e.target.value)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => loadRoster()} disabled={rosterLoading} variant="outline">
              <Users className="h-4 w-4 mr-1" /> {rosterLoading ? "Loading…" : "Reload Roster"}
            </Button>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <Eraser className="h-3.5 w-3.5 mr-1" /> Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ---- Step 2: mark ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">2</span>
            Mark Attendance
            <span className="text-xs font-normal text-muted-foreground ml-1">Choose Present / Absent from the dropdown, star for A+</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {roster.length > 0 ? (
            <div className="rounded-xl border border-border overflow-hidden">
              {/* Excel-style toolbar */}
              <div className="flex flex-wrap items-center gap-2 border-b-2 border-border bg-muted/60 px-3 py-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search student…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 h-8 text-sm"
                  />
                </div>
                <Button onClick={() => markAll("P")} variant="outline" size="sm" className="h-8">
                  <UserCheck className="h-3.5 w-3.5 mr-1" /> All Present
                </Button>
                <Button onClick={() => markAll("A")} variant="outline" size="sm" className="h-8">
                  <UserX className="h-3.5 w-3.5 mr-1" /> All Absent
                </Button>
                {counts.aPlus > 0 && (
                  <Button onClick={clearAPlus} variant="ghost" size="sm" className="h-8">
                    <Eraser className="h-3.5 w-3.5 mr-1" /> Clear A+
                  </Button>
                )}
                <span className="ml-auto text-xs font-semibold">
                  <span className="text-emerald-600">P {counts.present}</span>
                  {" · "}<span className="text-destructive">A {counts.absent}</span>
                  {" · "}<span className="text-amber-600">A+ {counts.aPlus}</span>
                </span>
              </div>

              {/* Excel-style grid sheet */}
              <div className="max-h-[520px] overflow-y-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-muted/95 backdrop-blur text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="border-b border-r border-border px-2 py-2.5 w-12 text-center">No.</th>
                      <th className="border-b border-r border-border px-3 py-2.5 text-left">Student</th>
                      <th className="border-b border-r border-border px-2 py-2.5 w-44 text-center">Status</th>
                      <th className="border-b border-border px-2 py-2.5 w-16 text-center">A+</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRoster.length === 0 && (
                      <tr>
                        <td colSpan={4} className="border-b border-border px-3 py-8 text-center text-sm text-muted-foreground">
                          No students match “{search}”.
                        </td>
                      </tr>
                    )}
                    {visibleRoster.map((s, i) => {
                      const m = marks[s._id] || { status: "P", aPlus: false };
                      return (
                        <tr key={s._id} className={cn("transition-colors", i % 2 === 1 ? "bg-muted/20" : "", "hover:bg-accent/30")}>
                          <td className="border-b border-r border-border px-2 py-2 text-center text-xs text-muted-foreground tabular-nums">
                            {i + 1}
                          </td>
                          <td className="border-b border-r border-border px-3 py-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar name={s.name} src={s.photo} className="h-8 w-8 text-[11px] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate leading-snug">{s.name}</p>
                                <p className="text-[11px] text-muted-foreground truncate leading-snug">
                                  {s.studentId} · {s.department} · {s.batch}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="border-b border-r border-border px-2 py-2">
                            <Select
                              value={m.status}
                              onChange={(e) => setStatus(s._id, e.target.value)}
                              aria-label={`Attendance for ${s.name}`}
                              className={cn(
                                "w-full h-9 px-2.5 text-sm font-semibold cursor-pointer rounded-md",
                                m.status === "A"
                                  ? "text-destructive bg-destructive/10 border-destructive/40"
                                  : "text-emerald-700 bg-emerald-500/10 border-emerald-500/30"
                              )}
                            >
                              <option value="P">Present</option>
                              <option value="A">Absent</option>
                            </Select>
                          </td>
                          <td className="border-b border-border px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => toggleAPlus(s._id)}
                              title={m.aPlus ? "Remove A+" : "Mark A+ (any student)"}
                              aria-label={`Toggle A+ for ${s.name}`}
                              className={cn(
                                "rounded-md p-2 transition-all",
                                m.aPlus
                                  ? "bg-amber-500/20 text-amber-600 ring-1 ring-amber-500/40"
                                  : "text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10"
                              )}
                            >
                              <Star className={cn("h-4 w-4", m.aPlus && "fill-current")} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Step 3: save */}
              <div className="px-4 py-3 border-t-2 border-border bg-accent/30 flex flex-wrap items-center gap-3">
                <Button onClick={handleSaveDraft} disabled={saveMutation.isPending} size="lg">
                  <FileCheck className="h-4 w-4 mr-1.5" />
                  {saveMutation.isPending ? "Saving…" : editingId ? "Update Draft" : "Save as Draft"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  <b>Step 3:</b> draft is safe — nothing is charged until you <b>review &amp; confirm</b> it below.
                  {counts.absent > 0 && <> Will create <b>{counts.absent} × {absentPenaltyLabel(setup.type)}</b></>}
                  {counts.absent > 0 && counts.aPlus > 0 && <> and </>}
                  {counts.aPlus > 0 && <><b>{counts.aPlus} × Ducks (A+)</b></>}
                  {counts.absent === 0 && counts.aPlus === 0 && <> No penalties will be created.</>}
                </p>
              </div>
            </div>
          ) : (
            !rosterLoading && (
              <EmptyState
                icon={Users}
                title="No students in the roster"
                description="Clear the filters above and reload the roster."
              />
            )
          )}
        </CardContent>
      </Card>

      {/* ---- Saved sheets ---- */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Saved Sheets — review & confirm</CardTitle>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
              <option value="">All statuses</option>
              <option value="draft">Drafts only</option>
              <option value="confirmed">Confirmed only</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading sheets…</p>
          ) : sheets.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No attendance sheets yet" description="Mark attendance above — it will appear here as a draft." />
          ) : (
            <div className="space-y-2">
              {sheets.map((s) => {
                const Icon = typeIcon(s.type);
                return (
                  <div key={s._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-4 py-3 hover:border-primary/40 hover:shadow-sm transition-all">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <p className="text-sm font-semibold">{typeLabel(s.type)} · {formatDate(s.date)}</p>
                      <p className="text-xs text-muted-foreground">
                        {[s.subject, s.course, s.department, s.semester ? `Sem ${s.semester}` : "", s.batch].filter(Boolean).join(" · ") || "—"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <span className="text-emerald-600 font-semibold">{s.presentCount} P</span>
                        {" · "}<span className="text-destructive font-semibold">{s.absentCount} A</span>
                        {" · "}<span className="text-amber-600 font-semibold">{s.aPlusCount} A+</span>
                        <span className="hidden sm:inline">{" · by "}{s.teacherName || s.createdBy?.name || "—"}</span>
                      </p>
                    </div>
                    <Badge variant={s.status === "confirmed" ? "success" : "warning"}>
                      {s.status === "confirmed" ? <><Check className="h-3 w-3 mr-0.5" /> Confirmed</> : "Draft"}
                    </Badge>
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openDetail(s)}>
                        <Eye className="h-3.5 w-3.5 mr-1" /> {s.status === "draft" ? "Review" : "View"}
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
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleting(s)} title={s.status === "confirmed" ? "Void sheet" : "Delete draft"}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---- Inline option manager (admin) ---- */}
      {managing && (
        <MasterManager type={managing} open={!!managing} onClose={() => setManaging(null)} />
      )}

      {/* ---- Detail / confirm modal ---- */}
      <Modal open={!!viewing || !!confirming} onClose={() => { setViewing(null); setConfirming(null); }} title="Review Attendance Sheet" className="max-w-2xl">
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
            ? `This will void the sheet and reverse ${deleting?.penalties?.length || 0} generated penalties. Student balances will be recalculated. Continue?`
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
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!sheet.marks) {
      attendanceService.get(sheet._id).then((s) => { setFull(s); setLoading(false); }).catch(() => setLoading(false));
    }
  }, [sheet._id]);

  if (loading || !full) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const list = (full.marks || []).filter((m) => {
    if (!q.trim()) return true;
    const needle = q.trim().toLowerCase();
    return (
      m.studentName?.toLowerCase().includes(needle) ||
      m.studentIdNo?.toLowerCase().includes(needle) ||
      m.student?.name?.toLowerCase().includes(needle)
    );
  });
  const absent = (full.marks || []).filter((m) => m.status === "A");
  const aPlus = (full.marks || []).filter((m) => m.aPlus);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          {(() => { const Icon = typeIcon(full.type); return <Icon className="h-5 w-5" />; })()}
        </div>
        <div>
          <p className="font-semibold">{typeLabel(full.type)} · {formatDate(full.date)}</p>
          <p className="text-muted-foreground text-xs">
            {[full.subject, full.course, full.department, full.batch].filter(Boolean).join(" · ") || "—"}
          </p>
        </div>
        <Badge variant={full.status === "confirmed" ? "success" : "warning"} className="ml-auto">
          {full.status === "confirmed" ? "Confirmed" : "Draft"}
        </Badge>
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

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search in this sheet…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      <div className="max-h-[300px] overflow-y-auto divide-y divide-border rounded-xl border border-border">
        {list.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No matches.</p>
        )}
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
          <Button onClick={doConfirm} disabled={confirming} size="lg">
            <Check className="h-4 w-4 mr-1.5" /> {confirming ? "Confirming…" : "Confirm & Generate Penalties"}
          </Button>
        </div>
      )}
    </div>
  );
}
