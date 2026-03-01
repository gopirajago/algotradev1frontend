"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { marketApi } from "@/lib/api";
import { formatCurrency, formatPct, pnlColor, segmentColor } from "@/lib/utils";
import { FlaskConical, Play, RefreshCw, TrendingUp, TrendingDown, Target, ShieldAlert } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import toast from "react-hot-toast";

const SEGMENTS = ["CASH", "FNO", "MCX"];
const TIMEFRAMES = ["5m", "15m", "30m", "1h", "1d"];
const STRATEGY_TYPES = [
  "EMA Crossover",
  "RSI Reversal",
  "MACD Momentum",
  "Bollinger Band Breakout",
  "Supertrend Following",
  "Opening Range Breakout",
  "Custom AI Strategy",
];

interface BacktestTrade {
  date: string;
  side: "BUY" | "SELL";
  entry: number;
  exit: number;
  qty: number;
  pnl: number;
  pnl_pct: number;
  exit_reason: string;
  bars_held: number;
}

interface BacktestResult {
  symbol: string;
  segment: string;
  strategy: string;
  timeframe: string;
  from_date: string;
  to_date: string;
  initial_capital: number;
  final_capital: number;
  total_pnl: number;
  total_pnl_pct: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  avg_win: number;
  avg_loss: number;
  max_drawdown: number;
  max_drawdown_pct: number;
  profit_factor: number;
  sharpe_ratio: number;
  trades: BacktestTrade[];
  equity_curve: { date: string; equity: number; drawdown: number }[];
  monthly_pnl: { month: string; pnl: number }[];
  ai_analysis: string;
}

export default function BacktestPage() {
  const [segment, setSegment] = useState("CASH");
  const [symbol, setSymbol] = useState("");
  const [symbols, setSymbols] = useState<string[]>([]);
  const [timeframe, setTimeframe] = useState("15m");
  const [strategyType, setStrategyType] = useState("EMA Crossover");
  const [capital, setCapital] = useState(100000);
  const [riskPct, setRiskPct] = useState(2);
  const [slPct, setSlPct] = useState(1.5);
  const [targetPct, setTargetPct] = useState(3);
  const [days, setDays] = useState(90);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [activeTab, setActiveTab] = useState<"summary" | "trades" | "equity" | "analysis">("summary");

  // Load saved strategies from localStorage
  const [savedStrategies, setSavedStrategies] = useState<any[]>([]);
  const [selectedStrategyId, setSelectedStrategyId] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("at_strategies");
    if (saved) setSavedStrategies(JSON.parse(saved));
  }, []);

  useEffect(() => {
    marketApi.symbols(segment).then((r) => {
      setSymbols(r.data.symbols || []);
      setSymbol("");
    }).catch(() => setSymbols([]));
  }, [segment]);

  // Pre-fill from selected strategy
  useEffect(() => {
    if (!selectedStrategyId) return;
    const strat = savedStrategies.find((s) => s.id === selectedStrategyId);
    if (strat) {
      setSegment(strat.segment);
      setTimeframe(strat.timeframe);
      setStrategyType(strat.strategy_type);
      setSlPct(strat.stop_loss_pct || 2);
      setTargetPct(strat.target_pct || 4);
      if (strat.symbols?.length) setSymbol(strat.symbols[0]);
    }
  }, [selectedStrategyId]);

  const runBacktest = async () => {
    if (!symbol) { toast.error("Select a symbol"); return; }
    setRunning(true);
    setResult(null);
    try {
      const res = await marketApi.backtest({
        symbol, segment, timeframe,
        strategy_type: strategyType,
        initial_capital: capital,
        risk_pct: riskPct,
        stop_loss_pct: slPct,
        target_pct: targetPct,
        days,
      });
      setResult(res.data);
      setActiveTab("summary");
      toast.success("Backtest complete!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Backtest failed. Check your API keys.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Backtest</h1>
            <p className="text-slate-400 text-sm mt-0.5">Test trading strategies against historical live data</p>
          </div>
        </div>

        {/* Config Panel */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-blue-400" />
            Backtest Configuration
          </h2>

          {/* Load from saved strategy */}
          {savedStrategies.length > 0 && (
            <div className="mb-5 p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
              <label className="block text-xs text-blue-400 mb-1.5">Load from saved strategy</label>
              <select
                value={selectedStrategyId}
                onChange={(e) => setSelectedStrategyId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">— Select a strategy —</option>
                {savedStrategies.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.segment} · {s.timeframe})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Segment</label>
              <select value={segment} onChange={(e) => setSegment(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Symbol *</label>
              <select value={symbol} onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">Select symbol</option>
                {symbols.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Timeframe</label>
              <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {TIMEFRAMES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">History (days)</label>
              <select value={days} onChange={(e) => setDays(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {[30, 60, 90, 180, 365].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-400 mb-1.5">Strategy Type</label>
              <select value={strategyType} onChange={(e) => setStrategyType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {STRATEGY_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Initial Capital (₹)</label>
              <input type="number" value={capital} onChange={(e) => setCapital(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Risk per Trade (%)</label>
              <input type="number" step="0.5" value={riskPct} onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Stop Loss (%)</label>
              <input type="number" step="0.5" value={slPct} onChange={(e) => setSlPct(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Target (%)</label>
              <input type="number" step="0.5" value={targetPct} onChange={(e) => setTargetPct(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button onClick={runBacktest} disabled={running}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white rounded-lg text-sm font-medium transition-colors">
              {running
                ? <><RefreshCw className="w-4 h-4 animate-spin" /> Running Backtest...</>
                : <><Play className="w-4 h-4" /> Run Backtest</>}
            </button>
            {symbol && (
              <p className="text-slate-500 text-xs">
                {symbol} · {segment} · {timeframe} · {days}d · SL {slPct}% / Target {targetPct}%
              </p>
            )}
          </div>
        </div>

        {/* Loading */}
        {running && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-12 text-center">
            <RefreshCw className="w-10 h-10 text-blue-400 mx-auto mb-3 animate-spin" />
            <p className="text-white font-medium">Running backtest...</p>
            <p className="text-slate-500 text-xs mt-1.5">Fetching historical data → applying signals → calculating P&L</p>
          </div>
        )}

        {/* Results */}
        {result && !running && (
          <div className="space-y-4">
            {/* Result header */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-white font-bold text-lg">{result.symbol}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded ${segmentColor(result.segment)}`}>{result.segment}</span>
              <span className="text-slate-400 text-xs">{result.strategy} · {result.timeframe}</span>
              <span className="text-slate-500 text-xs">{result.from_date} → {result.to_date}</span>
              <span className={`ml-auto text-lg font-bold ${pnlColor(result.total_pnl)}`}>
                {formatCurrency(result.total_pnl)} ({formatPct(result.total_pnl_pct)})
              </span>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-5 gap-3">
              {[
                { label: "Total Trades", value: result.total_trades, sub: `${result.winning_trades}W / ${result.losing_trades}L` },
                { label: "Win Rate", value: `${result.win_rate.toFixed(1)}%`, sub: `Avg win ₹${result.avg_win?.toFixed(0)}` },
                { label: "Max Drawdown", value: formatPct(result.max_drawdown_pct), sub: formatCurrency(result.max_drawdown), bad: true },
                { label: "Profit Factor", value: result.profit_factor?.toFixed(2), sub: "> 1.5 is good" },
                { label: "Final Capital", value: formatCurrency(result.final_capital), sub: `Started ${formatCurrency(result.initial_capital)}`, pnl: result.total_pnl },
              ].map((s, i) => (
                <div key={i} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-500">{s.label}</p>
                  <p className={`text-lg font-bold mt-0.5 ${"pnl" in s ? pnlColor(s.pnl as number) : s.bad ? "text-red-400" : "text-white"}`}>
                    {s.value}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
              <div className="flex border-b border-slate-800">
                {(["summary", "equity", "trades", "analysis"] as const).map((tab) => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={`px-5 py-3 text-sm font-medium capitalize transition-colors ${activeTab === tab ? "text-blue-400 border-b-2 border-blue-500" : "text-slate-400 hover:text-slate-200"}`}>
                    {tab === "equity" ? "Equity Curve" : tab === "analysis" ? "AI Analysis" : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              {/* Summary tab */}
              {activeTab === "summary" && (
                <div className="p-5 grid grid-cols-3 gap-5">
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Performance</h3>
                    {[
                      { label: "Net P&L", value: formatCurrency(result.total_pnl), pnl: result.total_pnl },
                      { label: "Return %", value: formatPct(result.total_pnl_pct), pnl: result.total_pnl },
                      { label: "Profit Factor", value: result.profit_factor?.toFixed(2) || "—" },
                      { label: "Sharpe Ratio", value: result.sharpe_ratio?.toFixed(2) || "—" },
                    ].map((r) => (
                      <div key={r.label} className="flex justify-between text-sm">
                        <span className="text-slate-400">{r.label}</span>
                        <span className={"pnl" in r ? pnlColor(r.pnl as number) : "text-white"}>{r.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Trade Statistics</h3>
                    {[
                      { label: "Total Trades", value: result.total_trades },
                      { label: "Win Rate", value: `${result.win_rate.toFixed(1)}%` },
                      { label: "Avg Win", value: formatCurrency(result.avg_win) },
                      { label: "Avg Loss", value: formatCurrency(result.avg_loss) },
                    ].map((r) => (
                      <div key={r.label} className="flex justify-between text-sm">
                        <span className="text-slate-400">{r.label}</span>
                        <span className="text-white">{r.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Risk Metrics</h3>
                    {[
                      { label: "Max Drawdown", value: `${formatCurrency(result.max_drawdown)} (${formatPct(result.max_drawdown_pct)})` },
                      { label: "Initial Capital", value: formatCurrency(result.initial_capital) },
                      { label: "Final Capital", value: formatCurrency(result.final_capital) },
                      { label: "Stop Loss / Target", value: `${slPct}% / ${targetPct}%` },
                    ].map((r) => (
                      <div key={r.label} className="flex justify-between text-sm">
                        <span className="text-slate-400">{r.label}</span>
                        <span className="text-white">{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Equity curve */}
              {activeTab === "equity" && result.equity_curve?.length > 0 && (
                <div className="p-5">
                  <p className="text-xs text-slate-500 mb-4">Portfolio equity over the backtest period</p>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={result.equity_curve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                      <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 10 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                      <Tooltip
                        contentStyle={{ background: "#0d1117", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", fontSize: 12 }}
                        formatter={(v: any, n: string) => [n === "equity" ? formatCurrency(v) : `${v.toFixed(1)}%`, n === "equity" ? "Portfolio" : "Drawdown"]}
                      />
                      <ReferenceLine y={result.initial_capital} stroke="#334155" strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="equity" stroke="#3b82f6" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                  {result.monthly_pnl?.length > 0 && (
                    <>
                      <p className="text-xs text-slate-500 mt-6 mb-3">Monthly P&L breakdown</p>
                      <div className="flex gap-2 flex-wrap">
                        {result.monthly_pnl.map((m) => (
                          <div key={m.month} className={`px-3 py-2 rounded-lg text-xs text-center min-w-[80px] ${m.pnl >= 0 ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-red-500/10 border border-red-500/20"}`}>
                            <p className="text-slate-400">{m.month}</p>
                            <p className={`font-medium mt-0.5 ${m.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{formatCurrency(m.pnl)}</p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Trades tab */}
              {activeTab === "trades" && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-800">
                        {["#", "Date", "Side", "Entry", "Exit", "Qty", "P&L", "P&L%", "Bars Held", "Exit Reason"].map((h) => (
                          <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.trades?.length === 0 ? (
                        <tr><td colSpan={10} className="text-center py-10 text-slate-500">No trades generated</td></tr>
                      ) : (
                        result.trades?.map((t, i) => (
                          <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                            <td className="px-4 py-2.5 text-slate-500 text-xs">{i + 1}</td>
                            <td className="px-4 py-2.5 text-slate-400 text-xs whitespace-nowrap">{t.date}</td>
                            <td className="px-4 py-2.5">
                              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${t.side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>{t.side}</span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-300 text-xs">₹{t.entry?.toFixed(2)}</td>
                            <td className="px-4 py-2.5 text-slate-300 text-xs">₹{t.exit?.toFixed(2)}</td>
                            <td className="px-4 py-2.5 text-slate-400 text-xs">{t.qty}</td>
                            <td className={`px-4 py-2.5 text-xs font-medium ${pnlColor(t.pnl)}`}>{formatCurrency(t.pnl)}</td>
                            <td className={`px-4 py-2.5 text-xs ${pnlColor(t.pnl_pct)}`}>{formatPct(t.pnl_pct)}</td>
                            <td className="px-4 py-2.5 text-slate-500 text-xs">{t.bars_held}</td>
                            <td className="px-4 py-2.5 text-slate-400 text-xs">{t.exit_reason}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* AI Analysis tab */}
              {activeTab === "analysis" && (
                <div className="p-5">
                  {result.ai_analysis ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-6 h-6 rounded bg-purple-500/20 flex items-center justify-center">
                          <span className="text-purple-400 text-xs font-bold">AI</span>
                        </div>
                        <span className="text-sm text-white font-medium">ChatGPT Strategy Analysis</span>
                      </div>
                      <div className="bg-slate-900/50 rounded-lg p-4 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                        {result.ai_analysis}
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm">No AI analysis available. Configure OpenAI API key in Settings.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!result && !running && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-16 text-center">
            <FlaskConical className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Configure parameters above and click Run Backtest</p>
            <p className="text-slate-600 text-xs mt-1.5">Uses historical market data via Groww API + AI analysis via ChatGPT</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
