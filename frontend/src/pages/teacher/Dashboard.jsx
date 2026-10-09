import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Users, UserCheck, Wallet, AlertCircle, TrendingUp, Calendar,
  Gavel, ScrollText, Bell, FileText, ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardService } from "../../services";
import { StatCard, PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Badge } from "../../components/ui";
import { BarChartCard, AreaChartCard, PieChartCard } from "../../components/charts/ChartCards";
import { formatMoney, formatDate, timeAgo, getPenaltyMeta } from "../../utils";

export default function TeacherDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["teacher-dashboard"],
    queryFn: dashboardService.teacher,
  });

  const cards = data?.cards;
  const charts = data?.charts;
  const activities = data?.recentActivities || [];
  const symbol = "৳";

  return (
    <PageContainer>
      <PageHeader title="Dashboard" description="Real-time overview of penalties, payments and activity." icon={Gavel} />

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-5"><Skeleton className="h-20 w-full" /></Card>
          ))
        ) : (
          <>
            <StatCard title="Total Students" value={cards?.totalStudents ?? 0} icon={Users} accent="primary" delay={0.05} subtitle="All enrolled" />
            <StatCard title="Active Students" value={cards?.activeStudents ?? 0} icon={UserCheck} accent="emerald" delay={0.1} subtitle="Currently active" />
            <StatCard title="Today's Fine" value={formatMoney(cards?.todaysFine, symbol)} icon={Wallet} accent="blue" delay={0.15} subtitle="Collected today" />
            <StatCard title="Pending Fine" value={formatMoney(cards?.pendingFine, symbol)} icon={AlertCircle} accent="amber" delay={0.2} subtitle="Total outstanding" />
            <StatCard title="Total Collected" value={formatMoney(cards?.totalCollected, symbol)} icon={TrendingUp} accent="emerald" delay={0.25} subtitle="All-time revenue" />
            <StatCard title="Monthly Collection" value={formatMoney(cards?.monthlyCollection, symbol)} icon={Calendar} accent="violet" delay={0.3} subtitle="This month" />
            <StatCard title="Monthly Pending" value={formatMoney(cards?.monthlyPending, symbol)} icon={AlertCircle} accent="rose" delay={0.35} subtitle="Outstanding this month" />
            <StatCard title="Active Penalties" value={charts?.penaltyTypePie?.reduce((s, p) => s + p.count, 0) ?? 0} icon={Gavel} accent="blue" delay={0.4} subtitle="Total assigned" />
          </>
        )}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Collection</CardTitle>
            <p className="text-xs text-muted-foreground">Revenue collected over the last 6 months</p>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <AreaChartCard data={charts?.monthlyCollection || []} yKey="total" color="#1e3a8a" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Penalty Type Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">Breakdown by type</p>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <PieChartCard data={charts?.penaltyTypePie || []} valueKey="count" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Fine Distribution by Department</CardTitle>
            <p className="text-xs text-muted-foreground">Total penalty amount per department</p>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <BarChartCard data={charts?.fineDistribution || []} yKey="total" color="#f59e0b" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Student-wise Top Fines</CardTitle>
            <p className="text-xs text-muted-foreground">Highest outstanding dues</p>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <BarChartCard data={charts?.studentWiseFine?.map(s => ({ label: s.name.split(" ")[0], total: s.total })) || []} yKey="total" color="#10b981" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Stats (Class Misses)</CardTitle>
            <p className="text-xs text-muted-foreground">By department</p>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64 w-full" /> : (
              <BarChartCard data={charts?.attendanceStats || []} yKey="misses" color="#ef4444" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Activities</CardTitle>
            <Link to="/audit" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : activities.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground text-center">No recent activities.</p>
          ) : (
            <ul className="divide-y divide-border">
              {activities.map((a) => (
                <li key={a._id} className="flex items-center gap-3 px-5 py-3">
                  <div className="rounded-lg bg-accent p-2 text-muted-foreground">
                    <ScrollText className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{a.actorName}</span>{" "}
                      <span className="text-muted-foreground">— {a.action.replace(/_/g, " ")}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.entity && `${a.entity} • `}{formatDate(a.createdAt)} • {a.ipAddress || "—"}
                    </p>
                  </div>
                  <Badge variant="muted">{timeAgo(a.createdAt)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: "/students", label: "Manage Students", icon: Users, color: "bg-blue-500" },
          { to: "/penalties", label: "Assign Penalty", icon: Gavel, color: "bg-rose-500" },
          { to: "/payments", label: "Record Payment", icon: Wallet, color: "bg-emerald-500" },
          { to: "/reports", label: "Generate Report", icon: FileText, color: "bg-amber-500" },
        ].map((a, i) => (
          <motion.div key={a.to} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={a.to} className="block rounded-xl border border-border bg-card p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
              <div className={`inline-flex rounded-lg ${a.color} p-2 text-white`}>
                <a.icon className="h-4 w-4" />
              </div>
              <p className="mt-2 font-medium text-sm">{a.label}</p>
              <ChevronRight className="h-4 w-4 text-muted-foreground mt-1" />
            </Link>
          </motion.div>
        ))}
      </div>
    </PageContainer>
  );
}
