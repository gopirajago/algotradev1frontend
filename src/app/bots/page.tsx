"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { botsApi, marketApi } from "@/lib/api";
import { formatCurrency, segmentColor, statusColor } from "@/lib/utils";
import { Bot, Plus, Play, Square, Pause, RefreshCw, Trash2, Settings, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

const SEGMENTS = ["CASH", "FNO", "MCX"];

const defaultForm = {
  name: "", segment: "CASH", strategy_name: "", strategy_description: "",
  symbols: [] as string[], max_capital: 100000, risk_per_trade: 1,
  max_daily_loss: 5, max_open_positions: 5, stop_loss_pct: 2, target_pct: 4,
  trailing_stop: false, use_news_filter: true,
};

export default function BotsPage() {
  const [bots, setBots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...defaultForm });
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedBot, setExpandedBot] = useState<number | null>(null);
  const [botLogs, setBotLogs] = useState<Record<number, any[]>>({});
  const [riskResult, setRiskResult] = useState<any>(null);
  const [cycleLoading, setCycleLoading] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await botsApi.list();
      setBots(res.data);
    } finally {
      setLoading(false);
    }
  };

  const loadSymbols = async (segment: string) => {
    const res = await marketApi.symbols(segment);
    setAvailableSymbols(res.data.symbols || []);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { loadSymbols(form.segment); }, [form.segment]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await botsApi.create(form);
      toast.success("Bot created successfully");
      setShowForm(false);
      setForm({ ...defaultForm });
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create bot");
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (id: number, action: "start" | "stop" | "pause") => {
    try {
      if (action === "start") await botsApi.start(id);
      else if (action === "stop") await botsApi.stop(id);
      else await botsApi.pause(id);
      toast.success(`Bot ${action}ed`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || `Failed to ${action} bot`);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this bot?")) return;
    try {
      await botsApi.delete(id);
      toast.success("Bot deleted");
      load();
    } catch { toast.error("Failed to delete bot"); }
  };

  const handleRunCycle = async (id: number) => {
    setCycleLoading(id);
    try {
      const res = await botsApi.runCycle(id);
      toast.success(`Cycle done: ${res.data.results.signals_generated} signals generated`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Cycle failed");
    } finally {
      setCycleLoading(null);
    }
  };

  const handleRiskCheck = async (id: number) => {
    try {
      const res = await botsApi.riskCheck(id);
      setRiskResult(res.data.risk_assessment);
      toast.success("Risk check complete");
    } catch { toast.error("Risk check failed"); }
  };

  const loadLogs = async (id: number) => {
    const res = await botsApi.logs(id);
    setBotLogs((prev) => ({ ...prev, [id]: res.data }));
  };

  const toggleExpand = (id: number) => {
    if (expandedBot === id) {
      setExpandedBot(null);
    } else {
      setExpandedBot(id);
      loadLogs(id);
    }
  };

  const toggleSymbol = (sym: string) => {
    setForm((prev) => ({
      ...prev,
      symbols: prev.symbols.includes(sym)
        ? prev.symbols.filter((s) => s !== sym)
        : [...prev.symbols, sym],
    }));
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Trading Bots</h1>
            <p className="text-slate-400 text-sm mt-0.5">Configure and manage your AI-powered trading bots</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Bot
          </button>
        </div>

        {/* Create Bot Form */}
        {showForm && (
          <div className="bg-[#0d1117] border border-blue-500/30 rounded-xl p-6">
            <h2 className="text-white font-semibold mb-5">Create New Bot</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Bot Name *</label>
                  <input
                    type="text" required placeholder="My NIFTY Bot"
                    value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Market Segment *</label>
                  <select
                    value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value, symbols: [] })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  >
                    {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Strategy Name</label>
                  <input
                    type="text" placeholder="EMA Crossover"
                    value={form.strategy_name} onChange={(e) => setForm({ ...form, strategy_name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Max Capital (₹)</label>
                  <input
                    type="number" value={form.max_capital}
                    onChange={(e) => setForm({ ...form, max_capital: parseFloat(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Risk Per Trade (%)</label>
                  <input
                    type="number" step="0.1" value={form.risk_per_trade}
                    onChange={(e) => setForm({ ...form, risk_per_trade: parseFloat(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Max Daily Loss (%)</label>
                  <input
                    type="number" step="0.1" value={form.max_daily_loss}
                    onChange={(e) => setForm({ ...form, max_daily_loss: parseFloat(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Stop Loss (%)</label>
                  <input
                    type="number" step="0.1" value={form.stop_loss_pct}
                    onChange={(e) => setForm({ ...form, stop_loss_pct: parseFloat(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Target (%)</label>
                  <input
                    type="number" step="0.1" value={form.target_pct}
                    onChange={(e) => setForm({ ...form, target_pct: parseFloat(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Max Open Positions</label>
                  <input
                    type="number" value={form.max_open_positions}
                    onChange={(e) => setForm({ ...form, max_open_positions: parseInt(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.trailing_stop} onChange={(e) => setForm({ ...form, trailing_stop: e.target.checked })} className="w-4 h-4 accent-blue-500" />
                  <span className="text-sm text-slate-300">Trailing Stop Loss</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.use_news_filter} onChange={(e) => setForm({ ...form, use_news_filter: e.target.checked })} className="w-4 h-4 accent-blue-500" />
                  <span className="text-sm text-slate-300">Use News Filter (Gemini)</span>
                </label>
              </div>

              {/* Symbol Selection */}
              <div>
                <label className="block text-xs text-slate-400 mb-2">Symbols to Trade ({form.symbols.length} selected)</label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {availableSymbols.map((sym) => (
                    <button
                      key={sym} type="button" onClick={() => toggleSymbol(sym)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        form.symbols.includes(sym)
                          ? "bg-blue-600 border-blue-500 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-300 hover:border-blue-500"
                      }`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white rounded-lg text-sm transition-colors">
                  {saving ? "Creating..." : "Create Bot"}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Risk Check Result */}
        {riskResult && (
          <div className={`border rounded-xl p-4 ${riskResult.risk_level === "CRITICAL" ? "bg-red-500/10 border-red-500/30" : riskResult.risk_level === "HIGH" ? "bg-amber-500/10 border-amber-500/30" : "bg-emerald-500/10 border-emerald-500/30"}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-white text-sm font-medium">Risk Assessment: {riskResult.risk_level}</span>
                <span className="text-slate-400 text-xs">Score: {riskResult.risk_score}/100</span>
              </div>
              <button onClick={() => setRiskResult(null)} className="text-slate-500 hover:text-slate-300 text-xs">Dismiss</button>
            </div>
            <p className="text-slate-300 text-xs mb-2">{riskResult.summary}</p>
            {riskResult.alerts?.length > 0 && (
              <ul className="text-xs text-slate-400 space-y-0.5">
                {riskResult.alerts.map((a: string, i: number) => <li key={i}>• {a}</li>)}
              </ul>
            )}
          </div>
        )}

        {/* Bot List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-slate-800/50 animate-pulse" />)}
          </div>
        ) : bots.length === 0 ? (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-12 text-center">
            <Bot className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No bots created yet</p>
            <p className="text-slate-600 text-xs mt-1">Create a bot to start automated signal generation</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bots.map((bot) => (
              <div key={bot.id} className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-colors">
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${bot.status === "RUNNING" ? "bg-emerald-500/20" : "bg-slate-800"}`}>
                        <Bot className={`w-5 h-5 ${bot.status === "RUNNING" ? "text-emerald-400" : "text-slate-400"}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-white font-medium text-sm">{bot.name}</h3>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${statusColor(bot.status)}`}>{bot.status}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${segmentColor(bot.segment)}`}>{bot.segment}</span>
                        </div>
                        <p className="text-slate-500 text-xs mt-0.5">
                          {bot.strategy_name || "Custom Strategy"} · Capital: {formatCurrency(bot.max_capital)} · {bot.symbols?.length || 0} symbols
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {bot.status !== "RUNNING" && (
                        <button onClick={() => handleAction(bot.id, "start")} className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 transition-colors" title="Start">
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {bot.status === "RUNNING" && (
                        <>
                          <button onClick={() => handleRunCycle(bot.id)} disabled={cycleLoading === bot.id} className="px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-xs flex items-center gap-1 transition-colors" title="Run cycle now">
                            <RefreshCw className={`w-3 h-3 ${cycleLoading === bot.id ? "animate-spin" : ""}`} />
                            Run Now
                          </button>
                          <button onClick={() => handleRiskCheck(bot.id)} className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 transition-colors" title="Risk Check">
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleAction(bot.id, "pause")} className="p-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 transition-colors" title="Pause">
                            <Pause className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleAction(bot.id, "stop")} className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors" title="Stop">
                            <Square className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {bot.status === "PAUSED" && (
                        <button onClick={() => handleAction(bot.id, "stop")} className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors" title="Stop">
                          <Square className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button onClick={() => toggleExpand(bot.id)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 transition-colors">
                        {expandedBot === bot.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={() => handleDelete(bot.id)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bot Stats Row */}
                  <div className="flex gap-4 mt-3 pt-3 border-t border-slate-800">
                    {[
                      { label: "SL", value: `${bot.stop_loss_pct}%` },
                      { label: "Target", value: `${bot.target_pct}%` },
                      { label: "Risk/Trade", value: `${bot.risk_per_trade}%` },
                      { label: "Max Loss/Day", value: `${bot.max_daily_loss}%` },
                      { label: "Max Positions", value: bot.max_open_positions },
                      { label: "News Filter", value: bot.use_news_filter ? "On" : "Off" },
                      { label: "Trailing SL", value: bot.trailing_stop ? "On" : "Off" },
                    ].map((s, i) => (
                      <div key={i} className="text-center">
                        <p className="text-slate-500 text-xs">{s.label}</p>
                        <p className="text-white text-xs font-medium mt-0.5">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expanded Logs */}
                {expandedBot === bot.id && (
                  <div className="border-t border-slate-800 bg-slate-900/30 p-4">
                    <h4 className="text-xs text-slate-400 font-medium mb-3">Symbols: {bot.symbols?.join(", ") || "None"}</h4>
                    <h4 className="text-xs text-slate-400 font-medium mb-2">Recent Logs</h4>
                    {botLogs[bot.id]?.length ? (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto scrollbar-thin">
                        {botLogs[bot.id].map((log: any) => (
                          <div key={log.id} className="flex items-start gap-2 text-xs">
                            <span className={`px-1.5 py-0.5 rounded flex-shrink-0 ${log.level === "ERROR" || log.level === "CRITICAL" ? "bg-red-500/20 text-red-400" : log.level === "WARNING" ? "bg-amber-500/20 text-amber-400" : "bg-blue-500/20 text-blue-400"}`}>{log.level}</span>
                            <span className="text-slate-300">{log.message}</span>
                            <span className="text-slate-600 ml-auto flex-shrink-0">{new Date(log.created_at).toLocaleTimeString("en-IN")}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-600 text-xs">No logs yet</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
