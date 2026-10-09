import { motion } from "framer-motion";
import { cn } from "../../utils";

export function StatCard({ title, value, icon: Icon, accent = "primary", subtitle, delay = 0 }) {
  const accents = {
    primary: "from-primary-600 to-primary-400",
    emerald: "from-emerald-500 to-emerald-400",
    amber: "from-amber-500 to-amber-400",
    rose: "from-rose-500 to-rose-400",
    violet: "from-violet-500 to-violet-400",
    blue: "from-blue-500 to-blue-400",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="stat-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className={cn("rounded-xl p-2.5 text-white shadow-lg bg-gradient-to-br", accents[accent])}>
          {Icon && <Icon className="h-5 w-5" />}
        </div>
      </div>
    </motion.div>
  );
}

export function PageHeader({ title, description, children, icon: Icon }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted-foreground mt-0.5">{description}</p>}
        </div>
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}

export function PageContainer({ children, className }) {
  return <div className={cn("space-y-6", className)}>{children}</div>;
}
