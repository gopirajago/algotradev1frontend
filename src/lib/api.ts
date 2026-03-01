import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;

// --- Auth ---
export const authApi = {
  login: (username: string, password: string) =>
    api.post("/api/auth/login", { username, password }),
  register: (data: { username: string; email: string; password: string; full_name?: string }) =>
    api.post("/api/auth/register", data),
  me: () => api.get("/api/auth/me"),
};

// --- Profile & API Keys ---
export const profileApi = {
  getApiKeys: () => api.get("/api/profile/api-keys"),
  updateApiKeys: (data: {
    groww_api_key?: string;
    groww_access_token?: string;
    openai_api_key?: string;
    gemini_api_key?: string;
  }) => api.put("/api/profile/api-keys", data),
  apiKeyStatus: () => api.get("/api/profile/api-keys/status"),
};

// --- Dashboard ---
export const dashboardApi = {
  stats: () => api.get("/api/dashboard/stats"),
  activity: () => api.get("/api/dashboard/activity"),
  performance: (days: number = 30) => api.get(`/api/dashboard/performance?days=${days}`),
};

// --- Bots ---
export const botsApi = {
  list: () => api.get("/api/bots/"),
  create: (data: object) => api.post("/api/bots/", data),
  get: (id: number) => api.get(`/api/bots/${id}`),
  update: (id: number, data: object) => api.put(`/api/bots/${id}`, data),
  delete: (id: number) => api.delete(`/api/bots/${id}`),
  start: (id: number) => api.post(`/api/bots/${id}/start`),
  stop: (id: number) => api.post(`/api/bots/${id}/stop`),
  pause: (id: number) => api.post(`/api/bots/${id}/pause`),
  runCycle: (id: number) => api.post(`/api/bots/${id}/run-cycle`),
  riskCheck: (id: number) => api.post(`/api/bots/${id}/risk-check`),
  logs: (id: number, limit = 50) => api.get(`/api/bots/${id}/logs?limit=${limit}`),
};

// --- Market ---
export const marketApi = {
  symbols: (segment: string) => api.get(`/api/market/symbols/${segment}`),
  quotes: (segment: string, symbols?: string) =>
    api.get(`/api/market/quotes/${segment}${symbols ? `?symbols=${symbols}` : ""}`),
  portfolio: () => api.get("/api/market/portfolio"),
  historical: (symbol: string, segment = "CASH", interval = "15min", days = 30) =>
    api.get(`/api/market/historical/${symbol}?segment=${segment}&interval=${interval}&days=${days}`),
  indicators: (symbol: string, segment = "CASH") =>
    api.get(`/api/market/indicators/${symbol}?segment=${segment}`),
  generateStrategy: (data: object) => api.post("/api/market/generate-strategy", data),
  indices: () => api.get("/api/market/indices"),
  backtest: (data: object) => api.post("/api/market/backtest", data),
};

// --- Signals ---
export const signalsApi = {
  list: (params?: object) => api.get("/api/signals/", { params }),
  today: () => api.get("/api/signals/today"),
  active: () => api.get("/api/signals/active"),
  get: (id: number) => api.get(`/api/signals/${id}`),
  stats: (days = 30) => api.get(`/api/signals/stats/summary?days=${days}`),
};

// --- Trades ---
export const tradesApi = {
  list: (params?: object) => api.get("/api/trades/", { params }),
  open: () => api.get("/api/trades/open"),
  today: () => api.get("/api/trades/today"),
  get: (id: number) => api.get(`/api/trades/${id}`),
  close: (id: number, exit_price: number, notes?: string) =>
    api.post(`/api/trades/${id}/close?exit_price=${exit_price}${notes ? `&notes=${notes}` : ""}`),
  refreshPrices: () => api.post("/api/trades/refresh-prices"),
  stats: (days = 30) => api.get(`/api/trades/stats/summary?days=${days}`),
};

// --- P&L ---
export const pnlApi = {
  daily: (params?: object) => api.get("/api/pnl/daily", { params }),
  monthly: (year?: number) => api.get(`/api/pnl/monthly${year ? `?year=${year}` : ""}`),
  today: () => api.get("/api/pnl/today"),
  segmentBreakdown: (from_date?: string, to_date?: string) =>
    api.get(`/api/pnl/segment-breakdown${from_date ? `?from_date=${from_date}&to_date=${to_date}` : ""}`),
  recalculate: () => api.post("/api/pnl/recalculate"),
};

// --- News ---
export const newsApi = {
  list: (params?: object) => api.get("/api/news/", { params }),
  today: () => api.get("/api/news/today"),
  fetch: (segments?: string, symbols?: string) =>
    api.post(`/api/news/fetch?${segments ? `segments=${segments}` : ""}${symbols ? `&symbols=${symbols}` : ""}`),
  calendar: () => api.get("/api/news/events-calendar"),
  highImpact: (days = 7) => api.get(`/api/news/high-impact?days=${days}`),
};
