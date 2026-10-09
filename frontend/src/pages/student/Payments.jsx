import { useQuery } from "@tanstack/react-query";
import { Wallet, Download } from "lucide-react";
import { myService, apiRoot } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, Button, EmptyState, Badge } from "../../components/ui";
import { DataTable } from "../../components/common/DataTable";
import { formatDate, formatMoney, getPaymentMethodMeta, downloadBlob } from "../../utils";
import toast from "react-hot-toast";

export default function StudentPayments() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-payments"],
    queryFn: () => myService.payments({ limit: 100 }),
  });

  const downloadReceipt = async (paymentId, receiptNo) => {
    try {
      const token = localStorage.getItem("finetrack_token");
      const res = await fetch(`${apiRoot}${myService.receiptUrl(paymentId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      downloadBlob(blob, `receipt-${receiptNo}.pdf`);
    } catch (err) {
      toast.error(err?.message || "Receipt download failed");
    }
  };

  return (
    <PageContainer>
      <PageHeader title="My Payments" description="All your recorded payments. Download PDF receipts anytime." icon={Wallet} />

      <Card>
        <CardContent className="p-0">
          <DataTable
            columns={[
              { key: "receiptNo", header: "Receipt", render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
              { key: "paymentDate", header: "Date", render: (p) => formatDate(p.paymentDate) },
              { key: "method", header: "Method", render: (p) => { const m = getPaymentMethodMeta(p.method); return <span className="inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${m.color}`} />{m.label}</span>; } },
              { key: "transactionId", header: "Txn ID", render: (p) => <span className="font-mono text-xs">{p.transactionId || "—"}</span> },
              { key: "paymentType", header: "Type", render: (p) => <Badge variant={p.paymentType === "full" ? "success" : "warning"}>{p.paymentType}</Badge> },
              { key: "amount", header: "Amount", render: (p) => <span className="font-semibold">{formatMoney(p.amount)}</span> },
              { key: "actions", header: "", render: (p) => (
                <Button variant="ghost" size="icon" onClick={() => downloadReceipt(p._id, p.receiptNo)} title="Download PDF">
                  <Download className="h-4 w-4" />
                </Button>
              )},
            ]}
            data={data?.items || []}
            loading={isLoading}
            pagination={data?.pagination}
            emptyState={<EmptyState icon={Wallet} title="No payments yet" description="Once your teacher records a payment, it'll appear here." />}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
