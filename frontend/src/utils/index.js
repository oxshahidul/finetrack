import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount, symbol = "৳") {
  const n = Number(amount || 0);
  return `${symbol}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(date, opts = {}) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    ...opts,
  });
}

export function formatDateTime(date) {
  if (!date) return "—";
  return new Date(date).toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(date) {
  if (!date) return "—";
  const diff = Date.now() - new Date(date).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mon = Math.floor(day / 30);
  if (mon < 12) return `${mon}mo ago`;
  return `${Math.floor(mon / 12)}y ago`;
}

export const PENALTY_TYPES = [
  { value: "class_miss", label: "Class Miss", emoji: "🍫", unit: "Chocolate" },
  { value: "class_test_miss", label: "Class Test Miss", emoji: "🍛", unit: "Kacchi" },
  { value: "a_plus", label: "A+", emoji: "🦆", unit: "Duck" },
  { value: "lab_miss", label: "Lab Miss", emoji: "🧪", unit: "৳2666.66" },
  { value: "presentation_fee", label: "Presentation Fee", emoji: "🎤", unit: "৳200" },
  { value: "custom", label: "Custom", emoji: "⚙️", unit: "Custom" },
];

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", color: "bg-emerald-500" },
  { value: "bkash", label: "bKash", color: "bg-pink-500" },
  { value: "nagad", label: "Nagad", color: "bg-orange-500" },
  { value: "rocket", label: "Rocket", color: "bg-purple-500" },
  { value: "bank", label: "Bank", color: "bg-blue-500" },
];

export function getPenaltyMeta(type) {
  return PENALTY_TYPES.find((p) => p.value === type) || { label: type, emoji: "📋", unit: "" };
}

export function getPaymentMethodMeta(method) {
  return PAYMENT_METHODS.find((m) => m.value === method) || { label: method, color: "bg-gray-500" };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function initials(name = "") {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
