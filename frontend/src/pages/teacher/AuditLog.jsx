import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText, Filter } from "lucide-react";
import { auditService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Button, Badge, Skeleton, EmptyState, Avatar } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDateTime } from "../../utils";

const ACTION_VARIANTS = {
  login: "info", logout: "muted",
  student_added: "success", student_updated: "warning", student_deleted: "danger", students_bulk_deleted: "danger", students_imported: "info",
  penalty_added: "danger", penalty_updated: "warning", penalty_deleted: "danger", penalty_bulk_added: "danger",
  payment_added: "success", payment_deleted: "danger", payment_bulk_added: "success",
  notice_sent: "info",
  custom_penalty_created: "info",
  settings_updated: "warning",
  password_changed: "warning", password_reset: "warning", password_reset_requested: "muted",
  profile_updated: "muted",
  report_exported: "info",
};

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ action: "", fromDate: "", toDate: "" });
  const [appliedFilters, setAppliedFilters] = useState({});

  const queryParams = { page, limit: 20, ...appliedFilters };

  const { data, isLoading } = useQuery({
    queryKey: ["audit", queryParams],
    queryFn: () => auditService.list(queryParams),
    keepPreviousData: true,
  });

  const { data: stats } = useQuery({
    queryKey: ["audit-stats"],
    queryFn: auditService.stats,
  });

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1); };
  const clearFilters = () => { setFilters({ action: "", fromDate: "", toDate: "" }); setAppliedFilters({}); setPage(1); };

  const columns = [
    {
      key: "actor", header: "Actor",
      render: (a) => (
        <div className="flex items-center gap-2">
          <Avatar name={a.actorName} className="h-7 w-7 text-xs" />
          <div>
            <p className="text-sm font-medium">{a.actorName}</p>
            <p className="text-xs text-muted-foreground capitalize">{a.actorModel}</p>
          </div>
        </div>
      ),
    },
    {
      key: "action", header: "Action",
      render: (a) => <Badge variant={ACTION_VARIANTS[a.action] || "muted"}>{a.action.replace(/_/g, " ")}</Badge>,
    },
    { key: "entity", header: "Entity", render: (a) => a.entity || "—" },
    { key: "ipAddress", header: "IP", render: (a) => <span className="font-mono text-xs">{a.ipAddress || "—"}</span> },
    { key: "createdAt", header: "Time", render: (a) => formatDateTime(a.createdAt) },
  ];

  return (
    <PageContainer>
      <PageHeader title="Audit Log" description="Every action is recorded with timestamp and IP." icon={ScrollText} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Actions</p>
          <p className="text-2xl font-bold">{stats?.totalActions || 0}</p>
        </Card>
        {(stats?.byAction || []).slice(0, 4).map((a) => (
          <Card key={a._id} className="p-4">
            <p className="text-xs text-muted-foreground capitalize">{a._id.replace(/_/g, " ")}</p>
            <p className="text-2xl font-bold">{a.count}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label>Action</Label>
            <Select value={filters.action} onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}>
              <option value="">All</option>
              {(stats?.byAction || []).map((a) => <option key={a._id} value={a._id}>{a._id.replace(/_/g, " ")}</option>)}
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
        emptyState={<EmptyState icon={ScrollText} title="No audit logs" />}
      />
    </PageContainer>
  );
}
