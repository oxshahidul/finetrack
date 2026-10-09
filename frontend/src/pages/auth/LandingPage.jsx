import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  GraduationCap, Users, Gavel, Wallet, BarChart3, Trophy, FileText,
  ShieldCheck, Zap, ArrowRight, CheckCircle2, Download, Package, Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useTheme } from "../../context/ThemeContext";

function DownloadSourceButton({ variant = "primary" }) {
  const [downloading, setDownloading] = useState(false);
  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/finetrack.zip");
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "finetrack.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Download started: finetrack.zip");
    } catch (err) {
      toast.error(err?.message || "Download failed");
    } finally {
      setDownloading(false);
    }
  };
  return variant === "primary" ? (
    <button onClick={handleDownload} disabled={downloading} className="btn btn-primary btn-lg">
      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {downloading ? "Preparing..." : "Download Source Code"}
    </button>
  ) : (
    <button onClick={handleDownload} disabled={downloading} className="btn btn-outline btn-lg">
      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
      {downloading ? "Preparing..." : "Download Source (.zip)"}
    </button>
  );
}

const features = [
  { icon: Users, title: "Student Management", desc: "Add, edit, search, import & export students with Excel. Track every detail in one place." },
  { icon: Gavel, title: "Penalty Engine", desc: "Auto-calculate fines, chocolates, kacchi & ducks based on configurable rules." },
  { icon: Wallet, title: "Payment Tracking", desc: "Record partial/full payments via Cash, bKash, Nagad, Rocket & Bank. PDF receipts." },
  { icon: BarChart3, title: "Analytics & Reports", desc: "Real-time dashboards, monthly trends, department comparisons & exports." },
  { icon: Trophy, title: "Fun Leaderboard", desc: "Most chocolates, top A+ students, hall of fame & zero-penalty hall." },
  { icon: FileText, title: "Audit & Compliance", desc: "Every action logged with timestamp, IP and user agent for full transparency." },
];

const stats = [
  { value: "8+", label: "Dashboard Cards" },
  { value: "5", label: "Payment Methods" },
  { value: "PDF/Excel/CSV", label: "Export Formats" },
  { value: "100%", label: "Role Based Access" },
];

export default function LandingPage() {
  const { institution } = useTheme();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/70 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/30">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold leading-tight">{institution?.institutionName || "FineTrack"}</p>
              <p className="text-xs text-muted-foreground leading-tight">Student Penalty Management</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn btn-ghost">Sign In</Link>
            <Link to="/login" className="btn btn-primary">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="container relative py-20 sm:py-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary mb-6">
              <Zap className="h-3 w-3" /> Production-ready • Full-Stack • JWT Secured
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1]">
              Track student penalties with
              <span className="gradient-text"> chocolate, kacchi & ducks</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              A modern, full-featured penalty management system for educational institutions. Built with React, Express & MongoDB — beautiful, fast and production-ready.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/login" className="btn btn-primary btn-lg">
                <ShieldCheck className="h-4 w-4" /> Login to Dashboard
              </Link>
              <a href="#features" className="btn btn-outline btn-lg">Explore Features</a>
              <DownloadSourceButton variant="outline" />
            </div>

            <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="glass-card p-4"
                >
                  <p className="text-2xl font-bold gradient-text">{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container py-20 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold tracking-tight">Everything you need to manage penalties</h2>
          <p className="mt-3 text-muted-foreground">From student records to PDF receipts — all in one beautifully designed system.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="group rounded-2xl border border-border bg-card p-6 transition-all hover:shadow-lg hover:-translate-y-1"
            >
              <div className="rounded-xl bg-primary/10 p-3 w-fit text-primary transition-transform group-hover:scale-110">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-lg">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Penalty Rules Showcase */}
      <section className="bg-card border-y border-border">
        <div className="container py-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-bold tracking-tight">The Penalty Rule Engine</h2>
            <p className="mt-3 text-muted-foreground">Auto-calculated. Configurable. Fun.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { emoji: "🍫", title: "1 Class Miss", value: "1 Chocolate" },
              { emoji: "🍛", title: "1 Class Test Miss", value: "1 Kacchi" },
              { emoji: "🦆", title: "1 A+", value: "2 Ducks" },
              { emoji: "🧪", title: "1 Lab Miss", value: "৳2666.66" },
              { emoji: "🎤", title: "Presentation", value: "৳200" },
            ].map((r, i) => (
              <motion.div
                key={r.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-border bg-background p-5 text-center hover:shadow-md transition-shadow"
              >
                <div className="text-4xl mb-2">{r.emoji}</div>
                <p className="text-sm text-muted-foreground">{r.title}</p>
                <p className="font-bold text-foreground mt-1">= {r.value}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="container py-20">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Built with modern, proven technology</h2>
            <p className="mt-3 text-muted-foreground">
              Production-ready stack with React + Vite on the frontend, Node.js + Express + MongoDB on the backend, secured with JWT and bcrypt.
            </p>
            <ul className="mt-6 space-y-2">
              {[
                "React + Vite + Tailwind + Shadcn UI",
                "Express + Mongoose + JWT + bcrypt",
                "Multer uploads, PDFKit receipts, ExcelJS import/export",
                "Recharts dashboards, Framer Motion animations",
                "Dark mode, responsive on all devices",
                "Docker support, ready for deployment",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {["React", "Vite", "Tailwind", "Express", "MongoDB", "JWT", "Recharts", "PDFKit", "ExcelJS", "Multer"].map((t) => (
              <div key={t} className="rounded-xl border border-border bg-card p-4 text-center font-semibold">
                {t}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-20">
        <div className="rounded-3xl bg-primary text-primary-foreground p-10 sm:p-16 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold">Ready to get started?</h2>
          <p className="mt-3 opacity-90">Login and start managing penalties in minutes — or download the full source code.</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/login" className="btn bg-white text-primary hover:bg-white/90 px-6 py-3">
              Login Now <ArrowRight className="h-4 w-4" />
            </Link>
            <DownloadSourceButton variant="primary" />
          </div>
          <p className="mt-4 text-xs opacity-75">📦 finetrack.zip • ~132KB • 121 files • Full React + Express + MongoDB source</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} {institution?.institutionName || "FineTrack"}. All rights reserved.</p>
          <p>Built with React, Express & MongoDB</p>
        </div>
      </footer>
    </div>
  );
}
