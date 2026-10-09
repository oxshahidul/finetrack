import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Download, Filter, Calendar, FileSpreadsheet, FileImage, FileType2 } from "lucide-react";
import toast from "react-hot-toast";
import { reportService, studentService, apiRoot } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Skeleton, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDate, formatMoney, getPenaltyMeta, getPaymentMethodMeta, downloadBlob } from "../../utils";

const RANGES = [
  { value: "daily", label: "Today" },
  { value: "weekly", label: "This Week" },
  { value: "monthly", label: "This Month" },
  { value: "semester", label: "This Semester" },
  { value: "custom", label: "Custom" },
];

export default function ReportsPage() {
  const [range, setRange] = useState("monthly");
  const [filters, setFilters] = useState({ studentId: "", department: "", semester: "", batch: "", fromDate: "", toDate: "" });

  const queryParams = { range, ...filters };

  const { data, isLoading } = useQuery({
    queryKey: ["report", queryParams],
    queryFn: () => reportService.generate(queryParams),
    enabled: !!range,
  });

  const { data: studentsData } = useQuery({
    queryKey: ["students-all"],
    queryFn: () => studentService.list({ limit: 100 }),
  });

  const handleExport = async (format) => {
    try {
      const token = localStorage.getItem("finetrack_token");
      const url = `${apiRoot}${reportService.exportUrl({ ...queryParams, format })}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const ext = format === "excel" ? "xlsx" : format === "csv" ? "csv" : "pdf";
      downloadBlob(blob, `report-${range}.${ext}`);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(err?.message || "Export failed");
    }
  };

  const summary = data?.summary;
  const symbol = "৳";

  return (
    <PageContainer>
      <PageHeader title="Reports" description="Generate, filter and export penalty & payment reports." icon={FileText} />

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <Label>Range</Label>
            <Select value={range} onChange={(e) => setRange(e.target.value)}>
              {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          </div>
          <div>
            <Label>Student</Label>
            <Select value={filters.studentId} onChange={(e) => setFilters((f) => ({ ...f, studentId: e.target.value }))}>
              <option value="">All</option>
              {(studentsData?.items || []).map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
            </Select>
          </div>
          <div>
            <Label>Department</Label>
            <Input value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} placeholder="CSE" />
          </div>
          <div>
            <Label>Semester</Label>
            <Input type="number" min="1" max="12" value={filters.semester} onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))} />
          </div>
          <div>
            <Label>Batch</Label>
            <Input value={filters.batch} onChange={(e) => setFilters((f) => ({ ...f, batch: e.target.value }))} placeholder="2024" />
          </div>
          {range === "custom" && (
            <>
              <div>
                <Label>From</Label>
                <Input type="date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} />
              </div>
              <div>
                <Label>To</Label>
                <Input type="date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} />
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <Button variant="outline" onClick={() => handleExport("excel")} disabled={isLoading}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </Button>
          <Button variant="outline" onClick={() => handleExport("csv")} disabled={isLoading}>
            <FileType2 className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("pdf")} disabled={isLoading}>
            <FileImage className="h-4 w-4" /> PDF
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <Card><CardContent><Skeleton className="h-32 w-full" /></CardContent></Card>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Total Collected</p>
            <p className="text-2xl font-bold text-emerald-600">{formatMoney(summary.totalCollected, symbol)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Total Penalty Amount</p>
            <p className="text-2xl font-bold text-amber-600">{formatMoney(summary.totalPenaltyAmount, symbol)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Payments Count</p>
            <p className="text-2xl font-bold">{summary.paymentsCount}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Penalties Count</p>
            <p className="text-2xl font-bold">{summary.penaltiesCount}</p>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Payments in Range</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "receiptNo", header: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
              { key: "paymentDate", header: "Date", render: (p) => formatDate(p.paymentDate) },
              { key: "student", header: "Student", render: (p) => p.student?.name || "—" },
              { key: "method", header: "Method", render: (p) => getPaymentMethodMeta(p.method).label },
              { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount, symbol)}</span> },
            ]}
            data={data?.payments || []}
            loading={isLoading}
            emptyState={<EmptyState icon={FileText} title="No payments in range" />}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Penalties in Range</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "date", header: "Date", render: (p) => formatDate(p.date) },
              { key: "student", header: "Student", render: (p) => p.student?.name || "—" },
              { key: "type", header: "Type", render: (p) => { const m = getPenaltyMeta(p.type); return `${m.emoji} ${m.label}`; } },
              { key: "reason", header: "Reason", render: (p) => p.reason || "—" },
              { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount, symbol)}</span> },
              { key: "status", header: "Status", render: (p) => <Badge variant={p.status === "paid" ? "success" : p.status === "partial" ? "warning" : "danger"}>{p.status}</Badge> },
            ]}
            data={data?.penalties || []}
            loading={isLoading}
            emptyState={<EmptyState icon={FileText} title="No penalties in range" />}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
