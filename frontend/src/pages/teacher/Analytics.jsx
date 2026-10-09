import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp, PieChart, Building2, GraduationCap, Users, Crown } from "lucide-react";
import { analyticsService } from "../../services";
import { PageContainer, PageHeader, StatCard } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Avatar, Badge } from "../../components/ui";
import { BarChartCard, AreaChartCard, PieChartCard, LineChartCard } from "../../components/charts/ChartCards";
import { formatMoney } from "../../utils";

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: analyticsService.analytics,
  });

  return (
    <PageContainer>
      <PageHeader title="Analytics" description="Deep insights into collections, distributions and trends." icon={BarChart3} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Monthly Pending" value={formatMoney(data?.monthlyPending || 0)} icon={TrendingUp} accent="rose" />
        <StatCard title="Top Penalty Type" value={data?.penaltyTypeDistribution?.[0]?._id || "—"} icon={PieChart} accent="primary" subtitle={`${data?.penaltyTypeDistribution?.[0]?.count || 0} occurrences`} />
        <StatCard title="Top Department" value={data?.departmentComparison?.[0]?._id || "—"} icon={Building2} accent="violet" subtitle={formatMoney(data?.departmentComparison?.[0]?.total || 0)} />
        <StatCard title="Total A+ Awards" value={data?.topAPlusStudents?.reduce((s, x) => s + x.count, 0) || 0} icon={GraduationCap} accent="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Fine Collection (12 months)</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <AreaChartCard data={data?.monthlyCollection || []} yKey="total" color="#1e3a8a" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Chart</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <LineChartCard data={data?.revenueChart || []} yKey="revenue" color="#10b981" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Penalty Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <PieChartCard data={data?.penaltyTypeDistribution || []} valueKey="count" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <BarChartCard data={data?.departmentComparison || []} yKey="total" color="#8b5cf6" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Semester Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <BarChartCard data={data?.semesterComparison || []} yKey="total" color="#f59e0b" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top A+ Students</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <ul className="space-y-3">
                {(data?.topAPlusStudents || []).slice(0, 5).map((s, i) => (
                  <li key={s._id} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/20 text-violet-600 font-bold text-sm">{i + 1}</div>
                    <Avatar name={s.name} className="h-8 w-8 text-xs" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.department}</p>
                    </div>
                    <Badge variant="info">{s.count} 🏆</Badge>
                  </li>
                ))}
                {(!data?.topAPlusStudents || data.topAPlusStudents.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">No A+ students yet.</p>
                )}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Penalized Students</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-64 w-full" /> : (
            <ul className="space-y-2">
              {(data?.topPenalizedStudents || []).map((s, i) => (
                <li key={s._id} className="flex items-center gap-3 border border-border rounded-lg p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/20 text-rose-600 font-bold text-sm">{i + 1}</div>
                  <Avatar name={s.name} className="h-8 w-8 text-xs" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.studentId} • {s.department}</p>
                  </div>
                  <span className="font-bold text-destructive">{formatMoney(s.total)}</span>
                </li>
              ))}
              {(!data?.topPenalizedStudents || data.topPenalizedStudents.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">No penalized students.</p>
              )}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
