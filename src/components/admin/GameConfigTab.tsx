"use client";

import React, { useState, useEffect } from "react";
import {
  Gamepad2,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Database,
  Link2,
  KeyRound,
  ToggleLeft,
  ToggleRight,
  AlertTriangle
} from "lucide-react";
import {
  GameConfig,
  loadGames,
  getCachedGames,
  createGameConfig,
  updateGameConfig,
  deleteGameConfig
} from "@/lib/gameRegistry";
import { refreshGames } from "@/lib/dataService";
import { motion, AnimatePresence } from "framer-motion";

interface FormState {
  gameSlug: string;
  displayName: string;
  licenseGameId: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  gameSlug: "",
  displayName: "",
  licenseGameId: "",
  supabaseUrl: "",
  supabaseAnonKey: "",
  isActive: true
};

export default function GameConfigTab() {
  const [games, setGames] = useState<GameConfig[]>(getCachedGames());
  const [isLoading, setIsLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ ...emptyForm });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<GameConfig | null>(null);

  const refresh = async () => {
    setIsLoading(true);
    try {
      const data = await loadGames();
      setGames(data);
      await refreshGames();
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (g: GameConfig) => {
    setEditingId(g.id);
    setForm({
      gameSlug: g.gameSlug,
      displayName: g.displayName,
      licenseGameId: g.licenseGameId,
      supabaseUrl: g.supabaseUrl,
      supabaseAnonKey: g.supabaseAnonKey,
      isActive: g.isActive
    });
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.gameSlug.trim() || !form.displayName.trim() || !form.supabaseUrl.trim() || !form.supabaseAnonKey.trim()) {
      setErrorMsg("Slug, nama, URL, dan anon key wajib diisi.");
      return;
    }

    try {
      if (editingId) {
        await updateGameConfig(editingId, {
          displayName: form.displayName.trim(),
          licenseGameId: form.licenseGameId.trim() || form.gameSlug.trim(),
          supabaseUrl: form.supabaseUrl.trim(),
          supabaseAnonKey: form.supabaseAnonKey.trim(),
          isActive: form.isActive
        });
      } else {
        await createGameConfig({
          gameSlug: form.gameSlug.trim().toLowerCase().replace(/\s+/g, "-"),
          displayName: form.displayName.trim(),
          licenseGameId: form.licenseGameId.trim() || form.gameSlug.trim(),
          supabaseUrl: form.supabaseUrl.trim(),
          supabaseAnonKey: form.supabaseAnonKey.trim(),
          isActive: form.isActive
        });
      }
      setIsModalOpen(false);
      await refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal menyimpan game. Cek koneksi Supabase master.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGameConfig(deleteTarget.id);
      setDeleteTarget(null);
      await refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal menghapus game.");
      setDeleteTarget(null);
    }
  };

  const handleToggleActive = async (g: GameConfig) => {
    try {
      await updateGameConfig(g.id, { isActive: !g.isActive });
      await refresh();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5 rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-md flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-indigo-400" /> Kelola Game
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Tambah, edit, atau nonaktifkan game tanpa perlu ubah environment variable atau deploy ulang.
          </p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold px-4 py-2.5 rounded-lg text-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Game Baru</span>
          </button>
          <button
            onClick={refresh}
            disabled={isLoading}
            className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {errorMsg && !isModalOpen && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      <div className="glass-panel rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
          <h3 className="text-xs font-extrabold tracking-wider uppercase text-slate-300 flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-400" />
            <span>Daftar Game Terdaftar ({games.length})</span>
          </h3>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
            <p className="text-xs text-slate-400 font-semibold animate-pulse">Memuat daftar game...</p>
          </div>
        ) : games.length === 0 ? (
          <div className="py-16 text-center text-slate-400 flex flex-col items-center gap-2">
            <Gamepad2 className="w-10 h-10 text-slate-600 mb-1" />
            <p className="text-sm font-bold text-white">Belum ada game terdaftar</p>
            <p className="text-xs text-slate-500">Klik &quot;Tambah Game Baru&quot; untuk mendaftarkan game pertama.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-center border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5">Nama Game</th>
                  <th className="py-4 px-5">Slug</th>
                  <th className="py-4 px-5">License Game ID</th>
                  <th className="py-4 px-5">Supabase Project</th>
                  <th className="py-4 px-5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs font-medium text-slate-200">
                {games.map(g => (
                  <tr key={g.id} className="hover:bg-slate-800/40 transition-colors group">
                    <td className="py-4 px-5 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(g)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border cursor-pointer transition-all ${
                          g.isActive
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : "bg-slate-800 text-slate-400 border-slate-700"
                        }`}
                        title="Klik untuk toggle aktif/nonaktif"
                      >
                        {g.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                        {g.isActive ? "AKTIF" : "NONAKTIF"}
                      </button>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap font-bold text-white group-hover:text-indigo-400 transition-colors">
                      {g.displayName}
                    </td>
                    <td className="py-4 px-5 font-mono text-[11px] text-purple-300 whitespace-nowrap">{g.gameSlug}</td>
                    <td className="py-4 px-5 text-slate-300 whitespace-nowrap">{g.licenseGameId}</td>
                    <td className="py-4 px-5 font-mono text-[11px]">
                      <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-indigo-300 inline-flex items-center gap-1">
                        <Link2 className="w-3 h-3" />
                        {g.supabaseUrl.replace("https://", "").replace(".supabase.co", "")}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(g)}
                          className="p-1.5 rounded bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-300 transition-all cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(g)}
                          className="p-1.5 rounded bg-slate-800 hover:bg-rose-600/30 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 transition-all cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700/80 rounded-xl p-6 max-w-md w-full space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-indigo-400" />
                  {editingId ? "Edit Game" : "Tambah Game Baru"}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nama Game</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Puzzle Rush"
                    value={form.displayName}
                    onChange={e => setForm({ ...form, displayName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Slug {editingId && <span className="text-slate-500 font-normal">(tidak bisa diubah)</span>}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingId}
                    placeholder="Contoh: puzzle-rush"
                    value={form.gameSlug}
                    onChange={e => setForm({ ...form, gameSlug: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">License Game ID</label>
                  <input
                    type="text"
                    placeholder="Contoh: Puzzle-Rush (default: sama dengan slug)"
                    value={form.licenseGameId}
                    onChange={e => setForm({ ...form, licenseGameId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Harus sama persis dengan GAME_ID di licenseManager.js game ini.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Supabase URL
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="https://xxxxxxxx.supabase.co"
                    value={form.supabaseUrl}
                    onChange={e => setForm({ ...form, supabaseUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3 h-3" /> Supabase Anon Key
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="sb_publishable_..."
                    value={form.supabaseAnonKey}
                    onChange={e => setForm({ ...form, supabaseAnonKey: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 font-mono resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={e => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-300">Aktif (tampil di dropdown &amp; dashboard)</span>
                </label>

                {errorMsg && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {errorMsg}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 cursor-pointer"
                  >
                    {editingId ? "Simpan Perubahan" : "Tambah Game"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700/80 rounded-xl p-6 max-w-sm w-full space-y-4"
            >
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-sm font-extrabold text-white">Hapus Game?</h3>
              </div>
              <p className="text-xs text-slate-400">
                Ini akan menghapus <strong className="text-white">{deleteTarget.displayName}</strong> dari daftar game. Data lisensi &amp;
                leaderboard yang sudah ada di Supabase project-nya tidak ikut terhapus, tapi game ini tidak akan muncul lagi di dashboard.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                >
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
