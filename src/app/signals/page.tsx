"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { signalsApi } from "@/lib/api";
import { formatCurrency, segmentColor, statusColor, formatDateTime } from "@/lib/utils";
import { Zap, RefreshCw, Filter } from "lucide-react";

const SEGMENTS = ["", "CASH", "FNO", "MCX"];
const STATUSES = ["", "GENERATED", "ACTIVE", "COMPLETED", "CANCELLED", "EXPIRED"];

export default function SignalsPage() {
  const [signals, setSignals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [segment, setSegment] = useState("");
  const [status, setStatus] = useState("");
  const [symbol, setSymbol] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (segment) params.segment = segment;
      if (status) params.status = status;
      if (symbol) params.symbol = symbol;
      const [sigRes, statsRes] = await Promise.allSettled([
        signalsApi.list(params),
        signalsApi.stats(30),
      ]);
      if (sigRes.status === "fulfilled") setSignals(sigRes.value.data);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [segment, status]);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Signals</h1>
            <p className="text-slate-400 text-sm mt-0.5">AI-generated trading signals from your bots</p>
          </div>
          <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: "Total (30d)", value: stats.total_signals },
              { label: "CASH", value: stats.by_segment?.CASH || 0 },
              { label: "F&O", value: stats.by_segment?.FNO || 0 },
              { label: "MCX", value: stats.by_segment?.MCX || 0 },
              { label: "Avg Confidence", value: `${stats.avg_confidence}%` },
            ].map((s, i) => (
              <div key={i} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4">
                <p className="text-slate-500 text-xs">{s.label}</p>
                <p className="text-white text-xl font-bold mt-1">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <select value={segment} onChange={(e) => setSegment(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500">
            {SEGMENTS.map((s) => <option key={s} value={s}>{s || "All Segments"}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500">
            {STATUSES.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
          </select>
          <input
            type="text" placeholder="Search symbol..." value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="bg-slate-900 border border-slate-700 text-sm text-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 w-40"
          />
          <button onClick={load} className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm flex items-center gap-1.5 transition-colors">
            <Filter className="w-3.5 h-3.5" /> Apply
          </button>
        </div>

        {/* Table */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  {["Symbol", "Segment", "Side", "Signal Price", "Target", "Stop Loss", "Qty", "Confidence", "Strategy", "Status", "Generated At"].map((h) => (
                    <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(8).fill(0).map((_, i) => (
                    <tr key={i} className="border-b border-slate-800/50">
                      {Array(11).fill(0).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-800 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : signals.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center py-12 text-slate-500">
                      <Zap className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No signals found. Start a bot to generate signals.</p>
                    </td>
                  </tr>
                ) : (
                  signals.map((s: any) => (
                    <tr key={s.id} className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{s.symbol}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-1.5 py-0.5 rounded ${segmentColor(s.segment)}`}>{s.segment}</span></td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${s.side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>{s.side}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{s.signal_price ? `₹${s.signal_price}` : "—"}</td>
                      <td className="px-4 py-3 text-emerald-400">{s.target_price ? `₹${s.target_price}` : "—"}</td>
                      <td className="px-4 py-3 text-red-400">{s.stop_loss_price ? `₹${s.stop_loss_price}` : "—"}</td>
                      <td className="px-4 py-3 text-slate-300">{s.quantity}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${s.confidence_score || 0}%` }} />
                          </div>
                          <span className="text-slate-400 text-xs">{s.confidence_score || 0}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs max-w-[120px] truncate">{s.strategy_used || "—"}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-1.5 py-0.5 rounded ${statusColor(s.status)}`}>{s.status}</span></td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDateTime(s.generated_at)}</td>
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
