import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Button, Input, Label, Spinner } from "../../components/ui";
import BannerSlider from "../../components/common/BannerSlider";

export default function LoginPage() {
  const { login } = useAuth();
  const { institution } = useTheme();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [role, setRole] = useState("teacher");

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: { email: "", password: "", role: "teacher", remember: true },
  });
  watch("role");

  const switchRole = (r) => {
    setRole(r);
    setValue("role", r);
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const user = await login({ ...data, role: data.role || role });
      toast.success("Login successful!");
      navigate(user.role === "student" ? "/student" : "/dashboard");
    } catch (err) {
      toast.error(err?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left visual — full-bleed slideshow background */}
      <div className="hidden lg:flex flex-col justify-between p-10 text-white relative overflow-hidden bg-black">
        {/* Slideshow fills the whole panel */}
        <BannerSlider full />

        {/* Readability scrim (subtle, top & bottom only) */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.5) 100%)",
          }}
        />

        {/* Header: logo + name, transparent overlay on the image */}
        <div className="relative z-10">
          <div className="flex items-center gap-2.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
            <div className="h-11 w-11 rounded-xl overflow-hidden bg-white/95 ring-1 ring-white/40 shadow-md flex items-center justify-center shrink-0">
              <img src="/BU-logo.jpg" alt="BU Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="font-bold leading-tight text-white">{institution?.institutionName || "FineTrack"}</p>
              <p className="text-xs text-white/85 leading-tight">Student Penalty Management System</p>
            </div>
          </div>
        </div>

        {/* Spacer (middle) — keeps justify-between layout */}
        <div className="relative z-10" aria-hidden="true" />

        <p className="relative z-10 text-xs text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
          © {new Date().getFullYear()} {institution?.institutionName || "FineTrack"}. All rights reserved.
        </p>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
          <p className="text-sm text-muted-foreground mt-1">Sign in to your account to continue.</p>

          {/* Role tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 p-1 rounded-xl bg-accent">
            {[
              { value: "teacher", label: "Teacher / Admin", icon: ShieldCheck },
              { value: "student", label: "Student", icon: User },
            ].map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => switchRole(t.value)}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-all ${
                  role === t.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <input type="hidden" {...register("role")} />

            <div className="space-y-1.5">
              <Label htmlFor="email">{role === "student" ? "Email or Student ID" : "Email"}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type={role === "student" ? "text" : "email"}
                  placeholder={role === "student" ? "you@example.com or 20220001" : "you@example.com"}
                  className="pl-9"
                  {...register("email", { required: role === "student" ? "Email or Student ID is required" : "Email is required" })}
                />
              </div>
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-9 pr-9"
                  {...register("password", { required: "Password is required" })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-border accent-primary"
                  {...register("remember")}
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-11">
              {submitting ? <Spinner /> : <>Sign In</>}
            </Button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 rounded-xl border border-dashed border-border bg-accent/40 p-4 text-xs">
            <p className="font-semibold mb-1">Demo Credentials</p>
            <p>👨‍🏫 Teacher: <code className="bg-card px-1 rounded">admin@finetrack.edu</code> / <code className="bg-card px-1 rounded">Admin@123</code></p>
            <p>🎓 Student: <code className="bg-card px-1 rounded">Student ID</code> / <code className="bg-card px-1 rounded">Bu@1234</code></p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
