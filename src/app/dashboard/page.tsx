"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { dashboardApi, tradesApi, signalsApi, newsApi } from "@/lib/api";
import { formatCurrency, formatPct, pnlColor, segmentColor, statusColor, formatDateTime } from "@/lib/utils";
import {
  TrendingUp, TrendingDown, Bot, Zap, Activity, BarChart2,
  RefreshCw, AlertTriangle, Newspaper, ChevronRight
} from "lucide-react";
import Link from "next/link";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [activity, setActivity] = useState<any>(null);
  const [performance, setPerformance] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [openTrades, setOpenTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, actRes, perfRes, newsRes, tradesRes] = await Promise.allSettled([
        dashboardApi.stats(),
        dashboardApi.activity(),
        dashboardApi.performance(30),
        newsApi.today(),
        tradesApi.open(),
      ]);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (actRes.status === "fulfilled") setActivity(actRes.value.data);
      if (perfRes.status === "fulfilled") setPerformance(perfRes.value.data.chart_data || []);
      if (newsRes.status === "fulfilled") setNews(newsRes.value.data.slice(0, 5));
      if (tradesRes.status === "fulfilled") setOpenTrades(tradesRes.value.data.slice(0, 5));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const statCards = stats ? [
    { label: "Total Capital", value: formatCurrency(stats.total_capital), icon: BarChart2, color: "blue" },
    { label: "Today's P&L", value: formatCurrency(stats.today_pnl), sub: formatPct(stats.today_pnl_pct), icon: stats.today_pnl >= 0 ? TrendingUp : TrendingDown, color: stats.today_pnl >= 0 ? "emerald" : "red", pnl: true },
    { label: "Month P&L", value: formatCurrency(stats.month_pnl), icon: BarChart2, color: stats.month_pnl >= 0 ? "emerald" : "red", pnl: true },
    { label: "Open Positions", value: stats.open_positions, icon: Activity, color: "purple" },
    { label: "Active Bots", value: stats.active_bots, icon: Bot, color: "blue" },
    { label: "Signals Today", value: stats.total_signals_today, icon: Zap, color: "amber" },
    { label: "Win Rate (Month)", value: `${stats.win_rate_month}%`, icon: TrendingUp, color: "emerald" },
    { label: "Trades Today", value: stats.total_trades_today, icon: Activity, color: "slate" },
  ] : [];

  const colorMap: any = {
    blue: "text-blue-400 bg-blue-500/10",
    emerald: "text-emerald-400 bg-emerald-500/10",
    red: "text-red-400 bg-red-500/10",
    purple: "text-purple-400 bg-purple-500/10",
    amber: "text-amber-400 bg-amber-500/10",
    slate: "text-slate-400 bg-slate-500/10",
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Dashboard</h1>
            <p className="text-slate-400 text-sm mt-0.5">Real-time overview of your trading activity</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-4 gap-4">
            {Array(8).fill(0).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {statCards.map((card, i) => (
              <div key={i} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-slate-400 text-xs">{card.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorMap[card.color]}`}>
                    <card.icon className="w-4 h-4" />
                  </div>
                </div>
                <p className={`text-xl font-bold ${card.pnl ? pnlColor(parseFloat(String(card.value).replace(/[₹,KLCr]/g, ""))) : "text-white"}`}>
                  {card.value}
                </p>
                {card.sub && <p className={`text-xs mt-0.5 ${pnlColor(stats?.today_pnl)}`}>{card.sub}</p>}
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-6">
          {/* Performance Chart */}
          <div className="col-span-2 bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">P&L Performance (30 days)</h2>
              <Link href="/pnl" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                View full report <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            {performance.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={performance}>
                  <defs>
                    <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                  <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 11 }} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                  <Tooltip
                    contentStyle={{ background: "#0d1117", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0" }}
                    formatter={(v: any) => [formatCurrency(v), "Cumulative P&L"]}
                  />
                  <Area type="monotone" dataKey="cumulative_pnl" stroke="#3b82f6" fill="url(#pnlGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
                No performance data yet. Start trading to see your P&L chart.
              </div>
            )}
          </div>

          {/* Recent News */}
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-slate-400" />
                Market News
              </h2>
              <Link href="/news" className="text-xs text-blue-400 hover:text-blue-300">View all</Link>
            </div>
            {news.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-8">
                No news fetched yet. Configure Gemini API key to get live news.
              </div>
            ) : (
              <div className="space-y-3">
                {news.map((n: any) => (
                  <div key={n.id} className="border-b border-slate-800 pb-3 last:border-0 last:pb-0">
                    <p className="text-xs text-white leading-snug line-clamp-2">{n.title}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-xs font-medium ${n.sentiment === "POSITIVE" ? "text-emerald-400" : n.sentiment === "NEGATIVE" ? "text-red-400" : "text-slate-400"}`}>
                        {n.sentiment}
                      </span>
                      <span className="text-slate-600 text-xs">·</span>
                      <span className="text-slate-500 text-xs">Impact: {n.impact_score}/10</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Open Positions */}
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Open Positions</h2>
              <Link href="/trades" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                All trades <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            {openTrades.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-8">No open positions</div>
            ) : (
              <div className="space-y-2">
                {openTrades.map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${t.side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                        {t.side}
                      </span>
                      <div>
                        <p className="text-sm text-white font-medium">{t.symbol}</p>
                        <p className="text-xs text-slate-500">{t.quantity} × ₹{t.entry_price}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-medium ${pnlColor(t.pnl)}`}>{formatCurrency(t.pnl || 0)}</p>
                      <p className={`text-xs ${pnlColor(t.pnl_pct)}`}>{formatPct(t.pnl_pct || 0)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Recent Signals</h2>
              <Link href="/signals" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
                All signals <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            {!activity?.recent_signals?.length ? (
              <div className="text-slate-500 text-xs text-center py-8">No signals generated yet. Start a bot to generate signals.</div>
            ) : (
              <div className="space-y-2">
                {activity.recent_signals.slice(0, 5).map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${s.side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                        {s.side}
                      </span>
                      <div>
                        <p className="text-sm text-white font-medium">{s.symbol}</p>
                        <p className="text-xs text-slate-500">{s.segment}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${statusColor(s.status)}`}>{s.status}</span>
                      <p className="text-xs text-slate-500 mt-0.5">{s.confidence}% conf</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bot Logs */}
        {activity?.recent_logs?.length > 0 && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Bot Activity Log</h2>
            <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin">
              {activity.recent_logs.map((log: any) => (
                <div key={log.id} className="flex items-start gap-3 text-xs py-1">
                  <span className={`px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0 ${
                    log.level === "ERROR" || log.level === "CRITICAL" ? "bg-red-500/20 text-red-400" :
                    log.level === "WARNING" ? "bg-amber-500/20 text-amber-400" :
                    "bg-blue-500/20 text-blue-400"
                  }`}>{log.level}</span>
                  <span className="text-slate-300 flex-1">{log.message}</span>
                  <span className="text-slate-600 flex-shrink-0">{formatDateTime(log.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
