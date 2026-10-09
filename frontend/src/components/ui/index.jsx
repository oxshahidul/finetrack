import { forwardRef } from "react";
import { cn } from "../../utils";

export function Button({ className, variant = "primary", size = "md", ...props }) {
  const variants = {
    primary: "btn btn-primary",
    secondary: "btn btn-secondary",
    outline: "btn btn-outline",
    ghost: "btn btn-ghost",
    danger: "btn btn-danger",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4",
    lg: "h-12 px-6 text-base",
    icon: "h-9 w-9 p-0",
  };
  return <button className={cn(variants[variant], sizes[size], className)} {...props} />;
}

export function Card({ className, ...props }) {
  return <div className={cn("rounded-2xl border border-border bg-card shadow-sm", className)} {...props} />;
}

export function CardHeader({ className, ...props }) {
  return <div className={cn("flex flex-col space-y-1 p-5 border-b border-border", className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return <h3 className={cn("text-base font-semibold leading-none tracking-tight", className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn("p-5", className)} {...props} />;
}

export function Badge({ className, variant = "default", ...props }) {
  const variants = {
    default: "bg-primary/10 text-primary border-primary/20",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    danger: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
    info: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    muted: "bg-muted text-muted-foreground border-border",
  };
  return <span className={cn("badge", variants[variant], className)} {...props} />;
}

export const Input = forwardRef(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn("input-base", className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn("input-base min-h-[80px] py-2", className)} {...props} />;
});

export function Label({ className, ...props }) {
  return <label className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)} {...props} />;
}

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn("input-base cursor-pointer pr-8", className)} {...props}>
      {children}
    </select>
  );
});

export function Separator({ className }) {
  return <div className={cn("h-px w-full bg-border", className)} />;
}

export function Skeleton({ className }) {
  return <div className={cn("skeleton h-4 w-full", className)} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      {Icon && (
        <div className="rounded-full bg-accent p-4 text-muted-foreground">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        {description && <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ className }) {
  return (
    <div className={cn("inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-primary", className)} />
  );
}

export function Avatar({ name = "", src = "", className }) {
  const init = name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  if (src) {
    return <img src={src} alt={name} className={cn("rounded-full object-cover", className)} />;
  }
  return (
    <div className={cn("flex items-center justify-center rounded-full bg-primary/10 text-primary font-semibold", className)}>
      {init || "U"}
    </div>
  );
}

export function Modal({ open, onClose, children, className, title, description }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={cn("relative w-full max-w-lg rounded-2xl bg-card border border-border shadow-xl animate-slide-up max-h-[90vh] overflow-y-auto", className)}>
        {(title || description) && (
          <div className="p-5 border-b border-border">
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = "Are you sure?", description, confirmLabel = "Confirm", cancelLabel = "Cancel", variant = "danger" }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} className="max-w-md">
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose}>{cancelLabel}</Button>
        <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
