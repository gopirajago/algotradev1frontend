"use client";
import { useEffect, useState } from "react";
import AppLayout from "@/components/Layout/AppLayout";
import { profileApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Key, CheckCircle, XCircle, Eye, EyeOff, Save, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user } = useAuth();
  const [keys, setKeys] = useState({
    groww_api_key: "", groww_access_token: "",
    openai_api_key: "", gemini_api_key: ""
  });
  const [status, setStatus] = useState<any>(null);
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [keysRes, statusRes] = await Promise.all([
        profileApi.getApiKeys(),
        profileApi.apiKeyStatus(),
      ]);
      setKeys({
        groww_api_key: keysRes.data.groww_api_key || "",
        groww_access_token: keysRes.data.groww_access_token || "",
        openai_api_key: keysRes.data.openai_api_key || "",
        gemini_api_key: keysRes.data.gemini_api_key || "",
      });
      setStatus(statusRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {};
      if (keys.groww_api_key && !keys.groww_api_key.includes("****")) payload.groww_api_key = keys.groww_api_key;
      if (keys.groww_access_token && !keys.groww_access_token.includes("****")) payload.groww_access_token = keys.groww_access_token;
      if (keys.openai_api_key && !keys.openai_api_key.includes("****")) payload.openai_api_key = keys.openai_api_key;
      if (keys.gemini_api_key && !keys.gemini_api_key.includes("****")) payload.gemini_api_key = keys.gemini_api_key;
      await profileApi.updateApiKeys(payload);
      toast.success("API keys saved successfully");
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save API keys");
    } finally {
      setSaving(false);
    }
  };

  const toggleShow = (key: string) => setShow((prev) => ({ ...prev, [key]: !prev[key] }));

  const apiFields = [
    {
      key: "groww_api_key",
      label: "Groww API Key",
      desc: "Your Groww API key from the Groww developer portal",
      statusKey: "groww_configured",
      placeholder: "Enter your Groww API key",
      link: "https://groww.in/",
      linkLabel: "Get Groww API Key"
    },
    {
      key: "groww_access_token",
      label: "Groww Access Token",
      desc: "Access token for Groww API authentication",
      statusKey: "groww_token_configured",
      placeholder: "Enter your Groww access token",
      link: "https://groww.in/",
      linkLabel: "Get Access Token"
    },
    {
      key: "openai_api_key",
      label: "OpenAI API Key (ChatGPT)",
      desc: "Used for AI strategy generation, signal analysis, and risk management",
      statusKey: "openai_configured",
      placeholder: "sk-...",
      link: "https://platform.openai.com/api-keys",
      linkLabel: "Get OpenAI API Key"
    },
    {
      key: "gemini_api_key",
      label: "Google Gemini API Key",
      desc: "Used for real-time market news fetching and event analysis",
      statusKey: "gemini_configured",
      placeholder: "AIza...",
      link: "https://aistudio.google.com/app/apikey",
      linkLabel: "Get Gemini API Key"
    },
  ];

  return (
    <AppLayout>
      <div className="p-6 max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-white">Profile & Settings</h1>
          <p className="text-slate-400 text-sm mt-0.5">Manage your account and API keys</p>
        </div>

        {/* User Info */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Account Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="text-sm text-white mt-0.5">{user?.full_name || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Username</p>
              <p className="text-sm text-white mt-0.5">@{user?.username}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Email</p>
              <p className="text-sm text-white mt-0.5">{user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Member Since</p>
              <p className="text-sm text-white mt-0.5">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
              </p>
            </div>
          </div>
        </div>

        {/* API Keys Status Summary */}
        {status && (
          <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <Key className="w-4 h-4 text-slate-400" />
              API Keys Status
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Groww API Key", ok: status.groww_configured },
                { label: "Groww Access Token", ok: status.groww_token_configured },
                { label: "OpenAI (ChatGPT)", ok: status.openai_configured },
                { label: "Google Gemini", ok: status.gemini_configured },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-900">
                  {item.ok
                    ? <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                  }
                  <span className="text-sm text-slate-300">{item.label}</span>
                  <span className={`ml-auto text-xs ${item.ok ? "text-emerald-400" : "text-slate-500"}`}>
                    {item.ok ? "Configured" : "Not set"}
                  </span>
                </div>
              ))}
            </div>
            {status.all_configured && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                ✓ All API keys configured — Bot is fully operational
              </div>
            )}
          </div>
        )}

        {/* API Keys Form */}
        <div className="bg-[#0d1117] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-white">API Key Configuration</h2>
            <button onClick={load} className="text-slate-500 hover:text-slate-300 transition-colors">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1,2,3,4].map(i => <div key={i} className="h-16 rounded-lg bg-slate-800/50 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-5">
              {apiFields.map((field) => (
                <div key={field.key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm text-white font-medium">{field.label}</label>
                    <a href={field.link} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
                      {field.linkLabel} ↗
                    </a>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">{field.desc}</p>
                  <div className="relative">
                    <input
                      type={show[field.key] ? "text" : "password"}
                      placeholder={field.placeholder}
                      value={(keys as any)[field.key]}
                      onChange={(e) => setKeys({ ...keys, [field.key]: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShow(field.key)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {show[field.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Saving..." : "Save API Keys"}
                </button>
                <p className="text-slate-600 text-xs mt-2">
                  Keys are stored securely in the database. Existing configured keys are masked with ****
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4">
          <h3 className="text-blue-400 text-sm font-medium mb-2">How API keys are used</h3>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li>• <span className="text-slate-300">Groww API Key + Token</span> — Fetches live market quotes, historical data, and portfolio info</li>
            <li>• <span className="text-slate-300">OpenAI (ChatGPT)</span> — Generates trading strategies, analyzes signals, and monitors risk</li>
            <li>• <span className="text-slate-300">Google Gemini</span> — Fetches real-time market news, events calendar, and news sentiment</li>
          </ul>
        </div>
      </div>
    </AppLayout>
  );
}
