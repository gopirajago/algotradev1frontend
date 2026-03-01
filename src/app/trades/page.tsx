"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { tradesApi } from "@/lib/api";
import { formatCurrency, formatPct, pnlColor, segmentColor, statusColor, formatDateTime } from "@/lib/utils";
import { Activity, RefreshCw, Filter } from "lucide-react";
import toast from "react-hot-toast";

const SEGMENTS = ["", "CASH", "FNO", "MCX"];
const STATUSES = ["", "OPEN", "CLOSED", "PARTIAL"];

export default function TradesPage() {
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [segment, setSegment] = useState("");
  const [status, setStatus] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (segment) params.segment = segment;
      if (status) params.status = status;
      const [tradesRes, statsRes] = await Promise.allSettled([
        tradesApi.list(params),
        tradesApi.stats(30),
      ]);
      if (tradesRes.status === "fulfilled") setTrades(tradesRes.value.data);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshPrices = async () => {
    setRefreshing(true);
    try {
      await tradesApi.refreshPrices();
      toast.success("Prices refreshed");
      load();
    } catch { toast.error("Failed to refresh prices"); }
    finally { setRefreshing(false); }
  };

  useEffect(() => { load(); }, [segment, status]);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Trades</h1>
            <p className="text-slate-400 text-sm mt-0.5">All bot-generated trade positions and history</p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleRefreshPrices} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh Prices
            </button>
            <button onClick={load} disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Reload
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: "Total Trades (30d)", value: stats.total_trades },
              { label: "Winning", value: stats.winning_trades },
              { label: "Losing", value: stats.losing_trades },
              { label: "Win Rate", value: `${stats.win_rate}%` },
              { label: "Net P&L", value: formatCurrency(stats.total_pnl), pnl: true, raw: stats.total_pnl },
            ].map((s, i) => (
              <div key={i} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4">
                <p className="text-slate-500 text-xs">{s.label}</p>
                <p className={`text-xl font-bold mt-1 ${s.pnl ? pnlColor(s.raw || 0) : "text-white"}`}>{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-3">
          <select value={segment} onChange={(e) => setSegment(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500">
            {SEGMENTS.map((s) => <option key={s} value={s}>{s || "All Segments"}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500">
            {STATUSES.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
          </select>
          <button onClick={load}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm flex items-center gap-1.5 transition-colors">
            <Filter className="w-3.5 h-3.5" /> Apply
          </button>
        </div>

        {/* Table */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  {["Symbol", "Seg", "Side", "Qty", "Entry", "Current", "Exit", "SL", "Target", "P&L", "P&L%", "Net P&L", "Status", "Entry Time"].map((h) => (
                    <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(8).fill(0).map((_, i) => (
                    <tr key={i} className="border-b border-slate-800/50">
                      {Array(14).fill(0).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-800 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : trades.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="text-center py-12 text-slate-500">
                      <Activity className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No trades found. Bots will populate trades when running.</p>
                    </td>
                  </tr>
                ) : (
                  trades.map((t: any) => (
                    <tr key={t.id} className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{t.symbol}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-1.5 py-0.5 rounded ${segmentColor(t.segment)}`}>{t.segment}</span></td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${t.side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>{t.side}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{t.quantity}</td>
                      <td className="px-4 py-3 text-slate-300">{t.entry_price ? `₹${t.entry_price}` : "—"}</td>
                      <td className="px-4 py-3 text-slate-300">{t.current_price ? `₹${t.current_price}` : "—"}</td>
                      <td className="px-4 py-3 text-slate-400">{t.exit_price ? `₹${t.exit_price}` : "—"}</td>
                      <td className="px-4 py-3 text-red-400 text-xs">{t.stop_loss ? `₹${t.stop_loss}` : "—"}</td>
                      <td className="px-4 py-3 text-emerald-400 text-xs">{t.target ? `₹${t.target}` : "—"}</td>
                      <td className={`px-4 py-3 font-medium ${pnlColor(t.pnl || 0)}`}>{formatCurrency(t.pnl || 0)}</td>
                      <td className={`px-4 py-3 text-xs ${pnlColor(t.pnl_pct || 0)}`}>{formatPct(t.pnl_pct || 0)}</td>
                      <td className={`px-4 py-3 font-medium ${pnlColor(t.net_pnl || 0)}`}>{formatCurrency(t.net_pnl || 0)}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-1.5 py-0.5 rounded ${statusColor(t.status)}`}>{t.status}</span></td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{t.entry_time ? formatDateTime(t.entry_time) : "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
