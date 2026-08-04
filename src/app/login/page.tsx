"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, AlertCircle, Eye, EyeOff, ShieldCheck } from "lucide-react";

type Mode = "login" | "register";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), password })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || "Terjadi kesalahan, coba lagi.");
        setIsLoading(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-black overflow-hidden font-sans px-4 py-10">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#540EE1] rounded-full blur-[120px] opacity-30 pointer-events-none" />
      <div className="absolute top-[20%] left-[20%] w-[300px] h-[300px] bg-[#AB7FEB] rounded-full blur-[100px] opacity-20 pointer-events-none" />

      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute w-2 h-2 rounded-full bg-[#AB7FEB] top-[10%] left-[30%] animate-ping duration-1000" />
        <div className="absolute w-3 h-3 rounded-full bg-[#540EE1] top-[75%] left-[80%] animate-pulse" />
        <div className="absolute w-1.5 h-1.5 rounded-full bg-white top-[40%] left-[70%] animate-ping" />
      </div>

      <div className="w-full max-w-md z-10">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#540EE1] to-[#AB7FEB] flex items-center justify-center border border-white/10 mb-4 animate-bounce">
            <ShieldCheck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight text-center">
            MJS Leaderboard
          </h1>
          <p className="text-sm text-gray-400 mt-2 font-medium tracking-wide text-center">
            ADMIN DASHBOARD SYSTEM
          </p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#AB7FEB] to-transparent" />

          {/* MODE TABS */}
          <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-black/40 rounded-2xl border border-white/10">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError("");
                }}
                className={`py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  mode === m
                    ? "bg-gradient-to-r from-[#540EE1] to-[#AB7FEB] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {m === "login" ? "Masuk" : "Daftar Akun"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[#AB7FEB] uppercase tracking-wider mb-2">
                Nama Akun
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  type="text"
                  required
                  minLength={3}
                  autoComplete="username"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama kamu..."
                  className="block w-full pl-11 pr-4 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#540EE1] focus:border-transparent transition-all duration-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#AB7FEB] uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-500" />
                </div>

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter..."
                  className="block w-full pl-11 pr-11 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#540EE1] focus:border-transparent transition-all duration-300 text-sm font-mono tracking-widest"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-[#AB7FEB] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2.5 p-3.5 bg-red-950/40 border border-red-500/20 rounded-2xl text-red-400 text-xs font-medium animate-shake">
                <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-gradient-to-r from-[#540EE1] to-[#AB7FEB] hover:from-[#490cc4] hover:to-[#9a6ee0] disabled:opacity-60 text-white font-bold rounded-2xl border border-white/10 transition-all duration-300 flex items-center justify-center gap-2 text-sm uppercase tracking-wider cursor-pointer"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : mode === "login" ? (
                "Masuk Dashboard"
              ) : (
                "Buat Akun & Masuk"
              )}
            </button>
          </form>

          <p className="text-center text-[11px] text-gray-500 mt-5">
            {mode === "login" ? (
              <>
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className="text-[#AB7FEB] font-semibold hover:underline cursor-pointer"
                >
                  Daftar di sini
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className="text-[#AB7FEB] font-semibold hover:underline cursor-pointer"
                >
                  Masuk di sini
                </button>
              </>
            )}
          </p>
        </div>

        <p className="text-center text-xs text-gray-600 mt-8 font-medium">
          © {new Date().getFullYear()} MJS Games. All rights reserved.
        </p>
      </div>
    </div>
  );
}
