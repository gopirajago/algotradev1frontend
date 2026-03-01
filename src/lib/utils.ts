import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  if (Math.abs(value) >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(2)}K`;
  return `₹${value.toFixed(2)}`;
}

export function formatPct(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function pnlColor(value: number): string {
  if (value > 0) return "text-emerald-400";
  if (value < 0) return "text-red-400";
  return "text-slate-400";
}

export function segmentColor(segment: string): string {
  switch (segment) {
    case "CASH": return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
    case "FNO": return "bg-purple-500/20 text-purple-400 border border-purple-500/30";
    case "MCX": return "bg-amber-500/20 text-amber-400 border border-amber-500/30";
    default: return "bg-slate-500/20 text-slate-400";
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case "RUNNING": return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    case "STOPPED": return "bg-red-500/20 text-red-400 border border-red-500/30";
    case "PAUSED": return "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30";
    case "ACTIVE": return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
    case "COMPLETED": return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
    case "OPEN": return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    case "CLOSED": return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
    default: return "bg-slate-500/20 text-slate-400";
  }
}

export function sentimentColor(sentiment: string): string {
  switch (sentiment) {
    case "POSITIVE": return "text-emerald-400";
    case "NEGATIVE": return "text-red-400";
    default: return "text-slate-400";
  }
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit", hour12: true
  });
}

export function formatDateTime(dateStr: string): string {
  return `${formatDate(dateStr)} ${formatTime(dateStr)}`;
}
