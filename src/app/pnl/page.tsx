"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { pnlApi } from "@/lib/api";
import { formatCurrency, pnlColor } from "@/lib/utils";
import { BarChart2, RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import toast from "react-hot-toast";

export default function PnLPage() {
  const [todayPnl, setTodayPnl] = useState<any>(null);
  const [monthly, setMonthly] = useState<any[]>([]);
  const [daily, setDaily] = useState<any[]>([]);
  const [breakdown, setBreakdown] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("monthly");

  const load = async () => {
    setLoading(true);
    try {
      const [todayRes, monthlyRes, dailyRes, breakRes] = await Promise.allSettled([
        pnlApi.today(),
        pnlApi.monthly(),
        pnlApi.daily(),
        pnlApi.segmentBreakdown(),
      ]);
      if (todayRes.status === "fulfilled") setTodayPnl(todayRes.value.data);
      if (monthlyRes.status === "fulfilled") setMonthly(monthlyRes.value.data.monthly_pnl || []);
      if (dailyRes.status === "fulfilled") setDaily(dailyRes.value.data || []);
      if (breakRes.status === "fulfilled") setBreakdown(breakRes.value.data.breakdown || {});
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculate = async () => {
    try {
      await pnlApi.recalculate();
      toast.success("P&L recalculated");
      load();
    } catch { toast.error("Recalculation failed"); }
  };

  useEffect(() => { load(); }, []);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">P&L Reports</h1>
            <p className="text-slate-400 text-sm mt-0.5">Profit & Loss analysis — daily, monthly, and by segment</p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleRecalculate} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
              <RefreshCw className="w-4 h-4" /> Recalculate
            </button>
            <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {/* Today's P&L */}
        {todayPnl && (
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Today Realized", value: formatCurrency(todayPnl.realized_pnl), raw: todayPnl.realized_pnl, pnl: true },
              { label: "Unrealized P&L", value: formatCurrency(todayPnl.unrealized_pnl), raw: todayPnl.unrealized_pnl, pnl: true },
              { label: "Total P&L", value: formatCurrency(todayPnl.total_pnl), raw: todayPnl.total_pnl, pnl: true },
              { label: "Win Rate Today", value: todayPnl.closed_trades > 0 ? `${((todayPnl.winning_trades / todayPnl.closed_trades) * 100).toFixed(1)}%` : "—", raw: 1 },
            ].map((c, i) => (
              <div key={i} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4">
                <p className="text-slate-500 text-xs">{c.label}</p>
                <p className={`text-xl font-bold mt-1 ${c.pnl ? pnlColor(c.raw) : "text-white"}`}>{c.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Segment Breakdown */}
        {Object.keys(breakdown).length > 0 && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">30-Day Segment Breakdown</h2>
            <div className="grid grid-cols-3 gap-4">
              {Object.values(breakdown).map((seg: any) => (
                <div key={seg.segment} className="bg-slate-900 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-white font-medium text-sm">{seg.segment}</span>
                    <span className={`text-sm font-bold ${pnlColor(seg.net_pnl)}`}>{formatCurrency(seg.net_pnl)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><p className="text-slate-500">Total Trades</p><p className="text-white">{seg.total_trades}</p></div>
                    <div><p className="text-slate-500">Win Rate</p><p className="text-white">{seg.win_rate}%</p></div>
                    <div><p className="text-slate-500">Winning</p><p className="text-emerald-400">{seg.winning}</p></div>
                    <div><p className="text-slate-500">Losing</p><p className="text-red-400">{seg.losing}</p></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Monthly P&L Chart */}
        {monthly.length > 0 && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Monthly P&L</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthly.slice().reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                <XAxis dataKey="month_label" tick={{ fill: "#64748b", fontSize: 11 }} />
                <YAxis tick={{ fill: "#64748b", fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip
                  contentStyle={{ background: "#0d1117", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0" }}
                  formatter={(v: any) => [formatCurrency(v), "Net P&L"]}
                />
                <Bar dataKey="net_pnl" radius={[4, 4, 0, 0]}>
                  {monthly.slice().reverse().map((entry, i) => (
                    <Cell key={i} fill={entry.net_pnl >= 0 ? "#10b981" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Daily/Monthly Table */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex border-b border-slate-800">
            {["monthly", "daily"].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab as any)}
                className={`px-5 py-3 text-sm font-medium capitalize transition-colors ${activeTab === tab ? "text-blue-400 border-b-2 border-blue-500" : "text-slate-400 hover:text-slate-200"}`}>
                {tab === "monthly" ? "Monthly Summary" : "Daily Records"}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            {activeTab === "monthly" ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Month", "Trades", "Won", "Lost", "Win Rate", "Gross P&L", "Charges", "Net P&L"].map((h) => (
                      <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array(6).fill(0).map((_, i) => (
                      <tr key={i} className="border-b border-slate-800/50">
                        {Array(8).fill(0).map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-800 rounded animate-pulse" /></td>
                        ))}
                      </tr>
                    ))
                  ) : monthly.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-10 text-slate-500">No P&L data yet. Complete trades to see reports.</td></tr>
                  ) : (
                    monthly.map((m: any, i) => (
                      <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                        <td className="px-4 py-3 font-medium text-white">{m.month_label}</td>
                        <td className="px-4 py-3 text-slate-300">{m.total_trades}</td>
                        <td className="px-4 py-3 text-emerald-400">{m.winning_trades}</td>
                        <td className="px-4 py-3 text-red-400">{m.losing_trades}</td>
                        <td className="px-4 py-3 text-slate-300">{m.win_rate}%</td>
                        <td className={`px-4 py-3 font-medium ${pnlColor(m.gross_pnl)}`}>{formatCurrency(m.gross_pnl)}</td>
                        <td className="px-4 py-3 text-slate-400">{formatCurrency(m.total_charges)}</td>
                        <td className={`px-4 py-3 font-bold ${pnlColor(m.net_pnl)}`}>{formatCurrency(m.net_pnl)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Date", "Trades", "Won", "Lost", "Win Rate", "Gross P&L", "Charges", "Net P&L"].map((h) => (
                      <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {daily.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-10 text-slate-500">No daily records yet.</td></tr>
                  ) : (
                    daily.map((d: any, i) => (
                      <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                        <td className="px-4 py-3 font-medium text-white">{d.record_date}</td>
                        <td className="px-4 py-3 text-slate-300">{d.total_trades}</td>
                        <td className="px-4 py-3 text-emerald-400">{d.winning_trades}</td>
                        <td className="px-4 py-3 text-red-400">{d.losing_trades}</td>
                        <td className="px-4 py-3 text-slate-300">{d.win_rate?.toFixed(1)}%</td>
                        <td className={`px-4 py-3 font-medium ${pnlColor(d.gross_pnl)}`}>{formatCurrency(d.gross_pnl)}</td>
                        <td className="px-4 py-3 text-slate-400">{formatCurrency(d.total_charges)}</td>
                        <td className={`px-4 py-3 font-bold ${pnlColor(d.net_pnl)}`}>{formatCurrency(d.net_pnl)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
