"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { newsApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { Newspaper, RefreshCw, Download, Calendar } from "lucide-react";
import toast from "react-hot-toast";

export default function NewsPage() {
  const [news, setNews] = useState<any[]>([]);
  const [calendar, setCalendar] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [activeTab, setActiveTab] = useState<"news" | "calendar">("news");

  const load = async () => {
    setLoading(true);
    try {
      const res = await newsApi.list({ limit: 50 });
      setNews(res.data);
    } finally {
      setLoading(false);
    }
  };

  const fetchLive = async () => {
    setFetching(true);
    try {
      const res = await newsApi.fetch("CASH,FNO,MCX");
      toast.success(`Fetched ${res.data.fetched} news items`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to fetch news. Check Gemini API key.");
    } finally {
      setFetching(false);
    }
  };

  const loadCalendar = async () => {
    try {
      const res = await newsApi.calendar();
      setCalendar(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to load calendar. Check Gemini API key.");
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (activeTab === "calendar" && !calendar) loadCalendar(); }, [activeTab]);

  const sentimentBadge = (s: string) => {
    if (s === "POSITIVE") return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    if (s === "NEGATIVE") return "bg-red-500/20 text-red-400 border border-red-500/30";
    return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
  };

  const impactColor = (score: number) => {
    if (score >= 8) return "text-red-400";
    if (score >= 5) return "text-amber-400";
    return "text-slate-400";
  };

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">News & Events</h1>
            <p className="text-slate-400 text-sm mt-0.5">Real-time market news powered by Google Gemini AI</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchLive} disabled={fetching}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white rounded-lg text-sm transition-colors">
              <Download className={`w-4 h-4 ${fetching ? "animate-bounce" : ""}`} />
              {fetching ? "Fetching..." : "Fetch Live News"}
            </button>
            <button onClick={load} disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Reload
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          {[
            { key: "news", label: "Market News", icon: Newspaper },
            { key: "calendar", label: "Events Calendar", icon: Calendar },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key as any)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${activeTab === key ? "text-blue-400 border-b-2 border-blue-500" : "text-slate-400 hover:text-slate-200"}`}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "news" && (
          <>
            {loading ? (
              <div className="grid grid-cols-2 gap-4">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="h-36 rounded-xl bg-slate-800/50 animate-pulse" />
                ))}
              </div>
            ) : news.length === 0 ? (
              <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-12 text-center">
                <Newspaper className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">No news fetched yet</p>
                <p className="text-slate-600 text-xs mt-1">Configure your Gemini API key and click "Fetch Live News"</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {news.map((n: any) => (
                  <div key={n.id} className="bg-[#0d1117] border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-sm text-white font-medium leading-snug flex-1">{n.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded flex-shrink-0 ${sentimentBadge(n.sentiment)}`}>
                        {n.sentiment}
                      </span>
                    </div>
                    {n.summary && <p className="text-xs text-slate-400 mb-3 leading-relaxed">{n.summary}</p>}
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs text-slate-500">{n.source || "Gemini AI"}</span>
                      <span className="text-slate-700">·</span>
                      <span className={`text-xs font-medium ${impactColor(n.impact_score)}`}>
                        Impact: {n.impact_score}/10
                      </span>
                      {n.event_type && (
                        <>
                          <span className="text-slate-700">·</span>
                          <span className="text-xs bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">{n.event_type}</span>
                        </>
                      )}
                    </div>
                    {n.affected_symbols?.length > 0 && (
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        {n.affected_symbols.slice(0, 5).map((sym: string) => (
                          <span key={sym} className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded">
                            {sym}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-600 mt-2">{formatDateTime(n.fetched_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "calendar" && (
          <div className="space-y-4">
            {!calendar ? (
              <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-12 text-center">
                <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">Loading events calendar...</p>
              </div>
            ) : (
              <>
                {calendar.most_important && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                    <p className="text-amber-400 text-xs font-medium mb-1">Most Important Upcoming Event</p>
                    <p className="text-white text-sm">{calendar.most_important}</p>
                  </div>
                )}
                <div className="bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-800">
                        {["Date", "Time", "Event", "Impact", "Segments", "Description"].map((h) => (
                          <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {calendar.events?.length === 0 ? (
                        <tr><td colSpan={6} className="text-center py-10 text-slate-500">No upcoming events</td></tr>
                      ) : (
                        calendar.events?.map((e: any, i: number) => (
                          <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                            <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{e.date}</td>
                            <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{e.time}</td>
                            <td className="px-4 py-3 font-medium text-white">{e.event}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-1.5 py-0.5 rounded ${
                                e.expected_impact === "HIGH" ? "bg-red-500/20 text-red-400" :
                                e.expected_impact === "MEDIUM" ? "bg-amber-500/20 text-amber-400" :
                                "bg-slate-500/20 text-slate-400"
                              }`}>{e.expected_impact}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                {e.affected_segments?.map((s: string) => (
                                  <span key={s} className="text-xs bg-blue-500/10 text-blue-400 px-1 py-0.5 rounded">{s}</span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-400 text-xs max-w-xs">{e.description}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
