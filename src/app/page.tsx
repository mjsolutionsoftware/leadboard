"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  KeyRound,
  Zap,
  RotateCcw,
  Trophy,
  LogOut,
  ShieldCheck,
  Gamepad2,
  Settings2,
  X,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GameId, GAMES, refreshGames } from "@/lib/dataService";

import LicenseManagementTab from "@/components/admin/LicenseManagementTab";
import ActivationCodeTab from "@/components/admin/ActivationCodeTab";
import DeviceResetTab from "@/components/admin/DeviceResetTab";
import LeaderboardTab from "@/components/admin/LeaderboardTab";
import GameConfigTab from "@/components/admin/GameConfigTab";

type AdminTab = "licenses" | "activation-codes" | "device-reset" | "leaderboard" | "game-config";

const SELECTED_GAME_KEY = "mjs_selected_game";

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("licenses");
  const [selectedGame, setSelectedGame] = useState<GameId>("");
  const [gamesLoaded, setGamesLoaded] = useState(false);
  const [adminName, setAdminName] = useState<string>("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const games = await refreshGames();
      if (games.length > 0) {
        // Tetap di game yang terakhir dipilih saat refresh, bukan balik ke default.
        const savedGame = typeof window !== "undefined" ? localStorage.getItem(SELECTED_GAME_KEY) : null;
        const stillValid = savedGame && games.some((g) => g.id === savedGame);
        setSelectedGame(stillValid ? (savedGame as GameId) : games[0].id);
      } else {
        setActiveTab("game-config");
      }
      setGamesLoaded(true);
    })();

    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name) setAdminName(data.name);
      })
      .catch(() => {});
  }, []);

  const handleSelectGame = (gameId: GameId) => {
    setSelectedGame(gameId);
    if (typeof window !== "undefined") {
      localStorage.setItem(SELECTED_GAME_KEY, gameId);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Tetap lanjut redirect meskipun request gagal
    }
    router.replace("/login");
    router.refresh();
  };

  const navTabs: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "licenses", label: "Manajemen Lisensi", icon: KeyRound },
    { id: "activation-codes", label: "Kode Aktivasi", icon: Zap },
    { id: "device-reset", label: "Reset Hardware", icon: RotateCcw },
    { id: "leaderboard", label: "Leaderboard & Skor", icon: Trophy },
    { id: "game-config", label: "Kelola Game", icon: Settings2 }
  ];

  const visibleNavTabs = GAMES.length > 0 ? navTabs : navTabs.filter(t => t.id === "game-config");

  if (!gamesLoaded) {
    return (
      <div className="min-h-screen w-full bg-[#0f172a] flex flex-col items-center justify-center gap-3">
        <Gamepad2 className="w-8 h-8 text-indigo-400 animate-pulse" />
        <p className="text-xs text-slate-400 font-semibold">Memuat daftar game...</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-[#0f172a] text-slate-100 font-sans selection:bg-indigo-600 selection:text-white pb-16 overflow-x-hidden">
      <div className="fixed top-[-10%] right-[-10%] w-[650px] h-[650px] bg-indigo-600/15 rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[550px] h-[550px] bg-purple-600/15 rounded-full blur-[150px] pointer-events-none z-0" />

      <header className="sticky top-0 z-40 w-full py-4 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <motion.div className="w-16 h-10 sm:w-20 sm:h-12 flex-shrink-0 relative overflow-hidden">
              <Image src="/mjs_logo.png" alt="MJS Logo" fill className="object-contain" />
            </motion.div>

            <div>
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white flex flex-wrap items-center gap-2 sm:gap-3">
                MJS Admin Dashboard
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  <ShieldCheck className="w-3 h-3 text-indigo-400" /> Licensing & Management
                </span>
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                {adminName ? `Halo, ${adminName} · ` : ""}Supabase Postgres Multi-Game Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {GAMES.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs font-semibold text-slate-200">
                <Gamepad2 className="w-4 h-4 text-indigo-400 shrink-0" />
                <select
                  value={selectedGame}
                  onChange={e => handleSelectGame(e.target.value as GameId)}
                  className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1"
                >
                  {GAMES.map(g => (
                    <option key={g.id} value={g.id} className="bg-slate-900 text-white font-semibold">
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-300 text-xs font-bold transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-0 mt-6 z-10 space-y-6">
        {GAMES.length === 0 && (
          <div className="glass-panel p-5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs font-semibold">
            Belum ada game terdaftar. Tambahkan game pertama di tab &quot;Kelola Game&quot; di bawah ini.
          </div>
        )}

        <div className="glass-panel p-2 rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-md">
          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {visibleNavTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    isActive ? "text-white" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTabBackground"
                      className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg -z-10"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "licenses" && <LicenseManagementTab selectedGame={selectedGame} />}
            {activeTab === "activation-codes" && <ActivationCodeTab selectedGame={selectedGame} />}
            {activeTab === "device-reset" && <DeviceResetTab selectedGame={selectedGame} />}
            {activeTab === "leaderboard" && <LeaderboardTab selectedGame={selectedGame} adminName={adminName} />}
            {activeTab === "game-config" && <GameConfigTab />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* LOGOUT CONFIRMATION ALERT */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700/80 rounded-xl p-6 max-w-sm w-full space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" /> Konfirmasi Logout
                </h3>
                <button
                  onClick={() => !isLoggingOut && setShowLogoutConfirm(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300">
                Apakah Anda yakin ingin keluar dari MJS Admin Dashboard?
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  disabled={isLoggingOut}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer flex items-center gap-2"
                >
                  {isLoggingOut && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {isLoggingOut ? "Keluar..." : "Ya, Logout"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
