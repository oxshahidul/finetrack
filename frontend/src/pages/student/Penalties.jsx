import { useQuery } from "@tanstack/react-query";
import { Gavel } from "lucide-react";
import { myService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, Badge, EmptyState } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDate, formatMoney, getPenaltyMeta } from "../../utils";

export default function StudentPenalties() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-penalties"],
    queryFn: () => myService.penalties({ limit: 100 }),
  });

  return (
    <PageContainer>
      <PageHeader title="My Penalties" description="Complete history of penalties assigned to you." icon={Gavel} />

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "date", header: "Date", render: (p) => formatDate(p.date) },
              { key: "type", header: "Type", render: (p) => { const m = getPenaltyMeta(p.type); return `${m.emoji} ${m.label}`; } },
              { key: "subject", header: "Subject", render: (p) => p.subject || "—" },
              { key: "course", header: "Course", render: (p) => p.course || "—" },
              { key: "teacherName", header: "Assigned By" },
              { key: "reason", header: "Reason", render: (p) => p.reason || "—" },
              { key: "remarks", header: "Remarks", render: (p) => p.remarks || "—" },
              { key: "quantity", header: "Qty" },
              { key: "amount", header: "Amount", render: (p) => formatMoney(p.amount) },
              { key: "status", header: "Status", render: (p) => (
                <Badge variant={p.status === "paid" ? "success" : p.status === "partial" ? "warning" : "danger"}>{p.status}</Badge>
              )},
            ]}
            data={data?.items || []}
            loading={isLoading}
            pagination={data?.pagination}
            emptyState={<EmptyState icon={Gavel} title="No penalties" description="Keep up the great work!" />}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
