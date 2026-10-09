import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { ArrowLeft, Mail, GraduationCap, ShieldCheck, User, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { authService } from "../../services";
import { Button, Input, Label, Spinner, Card } from "../../components/ui";

export default function ForgotPasswordPage() {
  const [role, setRole] = useState("teacher");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword({ ...data, role });
      if (res?.data?.resetToken) setResetToken(res.data.resetToken);
      setSent(true);
      toast.success("If the account exists, a reset link has been sent.");
    } catch (err) {
      toast.error(err?.message || "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background gradient-bg">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="p-6 sm:p-8">
          <Link to="/login" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" /> Back to login
          </Link>

          <div className="flex items-center gap-2 mb-1">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Reset password</h1>
              <p className="text-xs text-muted-foreground">We'll help you get back in.</p>
            </div>
          </div>

          {sent ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 text-sm">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="h-4 w-4" /> Request received
                </div>
                <p className="mt-1 text-muted-foreground">
                  If an account exists for that email, a reset token has been generated.
                </p>
                {resetToken && (
                  <div className="mt-3">
                    <p className="text-xs text-muted-foreground mb-1">Demo reset token (use within 30 min):</p>
                    <code className="block bg-card p-2 rounded text-xs break-all border border-border">{resetToken}</code>
                    <Link to={`/reset-password?role=${role}&token=${resetToken}`} className="mt-2 inline-block text-sm text-primary hover:underline">
                      Continue to reset →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-2 p-1 rounded-xl bg-accent">
                {[
                  { value: "teacher", label: "Teacher", icon: ShieldCheck },
                  { value: "student", label: "Student", icon: User },
                ].map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setRole(t.value)}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-all ${
                      role === t.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <t.icon className="h-4 w-4" /> {t.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      className="pl-9"
                      {...register("email", { required: "Email is required" })}
                    />
                  </div>
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <Button type="submit" disabled={submitting} className="w-full h-11">
                  {submitting ? <Spinner /> : "Send reset link"}
                </Button>
              </form>
            </>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
