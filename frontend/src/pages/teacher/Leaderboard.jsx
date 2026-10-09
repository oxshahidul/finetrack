import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Medal, Award, Star, Crown, Cookie, Fish, IndianRupee, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { analyticsService } from "../../services";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Avatar, Skeleton, Badge } from "../../components/ui";
import { formatMoney, cn } from "../../utils";

const SCOPES = [
  { value: "chocolate", label: "Most Chocolate 🍫", icon: Cookie, color: "from-amber-500 to-orange-500" },
  { value: "kacchi", label: "Most Kacchi 🍛", icon: IndianRupee, color: "from-orange-500 to-red-500" },
  { value: "duck", label: "Most Ducks 🦆", icon: Fish, color: "from-emerald-500 to-teal-500" },
  { value: "money", label: "Highest Fine 💰", icon: Trophy, color: "from-red-500 to-rose-500" },
  { value: "aplus", label: "Top A+ Students 🏆", icon: GraduationCap, color: "from-violet-500 to-purple-500" },
  { value: "fame", label: "Hall of Fame ⭐", icon: Star, color: "from-yellow-400 to-amber-500" },
  { value: "zero", label: "Zero Penalty Heroes 🌟", icon: Award, color: "from-blue-500 to-cyan-500" },
];

const RANK_STYLES = [
  { ring: "ring-amber-400", icon: Crown, badge: "bg-amber-500" },
  { ring: "ring-slate-300", icon: Medal, badge: "bg-slate-400" },
  { ring: "ring-orange-400", icon: Award, badge: "bg-orange-500" },
];

export default function LeaderboardPage() {
  const [scope, setScope] = useState("chocolate");

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", scope],
    queryFn: () => analyticsService.leaderboard(scope, 15),
  });

  const items = data?.items || [];
  const valueLabel = (s) => {
    switch (scope) {
      case "chocolate": return `${s.summary?.chocolate || 0} 🍫`;
      case "kacchi": return `${s.summary?.kacchi || 0} 🍛`;
      case "duck": return `${s.summary?.duck || 0} 🦆`;
      case "money": return formatMoney(s.summary?.totalDue || 0);
      case "aplus": return `${s.summary?.aPlusCount || 0} 🏆`;
      case "fame": return `${s.summary?.aPlusCount || 0} A+ • ${formatMoney(s.summary?.totalPaid || 0)} paid`;
      case "zero": return "🌟 Zero!";
      default: return "—";
    }
  };

  return (
    <PageContainer>
      <PageHeader title="Leaderboard" description="Fun section — celebrate the most (and least!) penalized students." icon={Trophy} />

      {/* Scope tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
        {SCOPES.map((s) => (
          <button
            key={s.value}
            onClick={() => setScope(s.value)}
            className={cn(
              "rounded-xl border p-3 text-left text-xs font-medium transition-all hover:-translate-y-0.5 hover:shadow-md",
              scope === s.value ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card"
            )}
          >
            <div className={cn("inline-flex rounded-lg p-1.5 text-white bg-gradient-to-br mb-1", s.color)}>
              <s.icon className="h-4 w-4" />
            </div>
            <p className="leading-tight">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Leaderboard list */}
      <Card>
        <CardHeader>
          <CardTitle>{SCOPES.find((s) => s.value === scope)?.label}</CardTitle>
          <p className="text-xs text-muted-foreground">Top {items.length} students</p>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : items.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No data for this category yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((s, i) => {
                const rank = RANK_STYLES[i] || null;
                return (
                  <motion.li
                    key={s._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="flex items-center gap-4 px-5 py-3"
                  >
                    <div className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full font-bold text-sm shrink-0",
                      i === 0 ? "bg-amber-500/20 text-amber-600" : i === 1 ? "bg-slate-300/30 text-slate-600" : i === 2 ? "bg-orange-500/20 text-orange-600" : "bg-accent text-muted-foreground"
                    )}>
                      {i + 1}
                    </div>
                    <Avatar name={s.name} src={s.photo} className={cn("h-10 w-10 text-sm", rank && `ring-2 ${rank.ring}`)} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.studentId} • {s.department} • Sem {s.semester}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{valueLabel(s)}</p>
                      {i === 0 && <Badge variant="warning" className="mt-0.5">🏆 Leader</Badge>}
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
