"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Bot, TrendingUp, Activity, BarChart2,
  Newspaper, History, Settings, LogOut, Zap, FlaskConical,
  ChevronDown, BookOpen
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/bots", label: "Bots", icon: Bot },
  { href: "/market", label: "Market", icon: TrendingUp },
  { href: "/strategies", label: "Strategies", icon: BookOpen },
  { href: "/backtest", label: "Backtest", icon: FlaskConical },
  { href: "/signals", label: "Signals", icon: Zap },
  { href: "/trades", label: "Trades", icon: Activity },
  { href: "/pnl", label: "P&L", icon: BarChart2 },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/history", label: "History", icon: History },
];

export default function TopNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  return (
    <header className="bg-[#0d1117] border-b border-slate-800 sticky top-0 z-40">
      {/* Top bar: logo + user */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-slate-800/60">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <span className="text-white font-bold text-sm">AlgoTrader</span>
            <span className="text-slate-500 text-xs ml-2">Indian Markets</span>
          </div>
          {/* Market badges */}
          <div className="hidden md:flex items-center gap-1 ml-3">
            {["NSE", "BSE", "F&O", "MCX"].map((m) => (
              <span key={m} className="text-xs px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 border border-slate-700">
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
              {user?.full_name?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm text-white font-medium leading-none">{user?.full_name || user?.username}</p>
              <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userMenuOpen ? "rotate-180" : ""}`} />
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-48 bg-[#0d1117] border border-slate-700 rounded-xl shadow-xl z-20 py-1">
                <Link href="/profile" onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">
                  <Settings className="w-4 h-4" />
                  Settings & API Keys
                </Link>
                <hr className="border-slate-800 my-1" />
                <button onClick={() => { logout(); setUserMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Navigation tab bar */}
      <nav className="flex items-center gap-0.5 px-4 overflow-x-auto scrollbar-none">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors relative",
                active
                  ? "text-blue-400 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-500 after:rounded-t"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 rounded-t"
              )}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
