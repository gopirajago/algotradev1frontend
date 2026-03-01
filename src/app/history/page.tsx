"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { tradesApi, signalsApi } from "@/lib/api";
import { formatCurrency, formatPct, pnlColor, segmentColor, statusColor, formatDateTime } from "@/lib/utils";
import { History, RefreshCw } from "lucide-react";

export default function HistoryPage() {
  const [trades, setTrades] = useState<any[]>([]);
  const [signals, setSignals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"trades" | "signals">("trades");

  const load = async () => {
    setLoading(true);
    try {
      const [tradesRes, signalsRes] = await Promise.allSettled([
        tradesApi.list({ status: "CLOSED", limit: 100 }),
        signalsApi.list({ status: "COMPLETED", limit: 100 }),
      ]);
      if (tradesRes.status === "fulfilled") setTrades(tradesRes.value.data);
      if (signalsRes.status === "fulfilled") setSignals(signalsRes.value.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">History</h1>
            <p className="text-slate-400 text-sm mt-0.5">Complete historical record of trades and signals</p>
          </div>
          <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          {[
            { key: "trades", label: `Closed Trades (${trades.length})` },
            { key: "signals", label: `Completed Signals (${signals.length})` },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setTab(key as any)}
              className={`px-5 py-3 text-sm font-medium transition-colors ${tab === key ? "text-blue-400 border-b-2 border-blue-500" : "text-slate-400 hover:text-slate-200"}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === "trades" && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Symbol", "Seg", "Side", "Qty", "Entry", "Exit", "P&L", "P&L%", "Net P&L", "Entry Time", "Exit Time"].map((h) => (
                      <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3 whitespace-nowrap">{h}</th>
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
                  ) : trades.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="text-center py-12 text-slate-500">
                        <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p>No closed trades yet</p>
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
                        <td className="px-4 py-3 text-slate-300">{t.exit_price ? `₹${t.exit_price}` : "—"}</td>
                        <td className={`px-4 py-3 font-medium ${pnlColor(t.pnl || 0)}`}>{formatCurrency(t.pnl || 0)}</td>
                        <td className={`px-4 py-3 text-xs ${pnlColor(t.pnl_pct || 0)}`}>{formatPct(t.pnl_pct || 0)}</td>
                        <td className={`px-4 py-3 font-medium ${pnlColor(t.net_pnl || 0)}`}>{formatCurrency(t.net_pnl || 0)}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{t.entry_time ? formatDateTime(t.entry_time) : "—"}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{t.exit_time ? formatDateTime(t.exit_time) : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "signals" && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Symbol", "Segment", "Side", "Signal Price", "Target", "Stop Loss", "Confidence", "Strategy", "Status", "Generated At"].map((h) => (
                      <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array(8).fill(0).map((_, i) => (
                      <tr key={i} className="border-b border-slate-800/50">
                        {Array(10).fill(0).map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-800 rounded animate-pulse" /></td>
                        ))}
                      </tr>
                    ))
                  ) : signals.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-500">
                        <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p>No completed signals yet</p>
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
                        <td className="px-4 py-3 text-slate-400 text-xs">{s.confidence_score || 0}%</td>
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
        )}
      </div>
    </AppLayout>
  );
}
