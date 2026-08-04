import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseMaster } from './supabase';

export interface GameConfig {
  id: string;
  gameSlug: string;
  displayName: string;
  licenseGameId: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  isActive: boolean;
  createdAt: string;
}

let cachedGames: GameConfig[] = [];
let hasLoaded = false;
const clientCache = new Map<string, SupabaseClient>();

function mapRow(item: any): GameConfig {
  return {
    id: item.id,
    gameSlug: item.gameSlug || item.game_slug || '',
    displayName: item.displayName || item.display_name || item.gameSlug || item.game_slug || 'Game',
    licenseGameId: item.licenseGameId || item.license_game_id || item.gameSlug || item.game_slug || '',
    supabaseUrl: item.supabaseUrl || item.supabase_url || '',
    supabaseAnonKey: item.supabaseAnonKey || item.supabase_anon_key || '',
    isActive: typeof item.isActive !== 'undefined' ? item.isActive : (item.is_active ?? true),
    createdAt: item.createdAt || item.created_at || new Date().toISOString()
  };
}

export async function loadGames(): Promise<GameConfig[]> {
  const { data, error } = await supabaseMaster
    .from('GameConfig')
    .select('*')
    .order('createdAt', { ascending: true });

  if (!error && data) {
    cachedGames = data.map(mapRow);
  } else if (error) {
    console.error('loadGames error:', error.message);
  }
  hasLoaded = true;
  return cachedGames;
}

export function getCachedGames(): GameConfig[] {
  return cachedGames;
}

export async function ensureGamesLoaded(): Promise<GameConfig[]> {
  if (!hasLoaded) {
    await loadGames();
  }
  return cachedGames;
}

export function getClientForGame(cfg: GameConfig): SupabaseClient {
  if (!clientCache.has(cfg.gameSlug)) {
    clientCache.set(cfg.gameSlug, createClient(cfg.supabaseUrl, cfg.supabaseAnonKey));
  }
  return clientCache.get(cfg.gameSlug)!;
}

export function findGameConfig(gameIdOrSlug?: string): GameConfig | undefined {
  if (!gameIdOrSlug) return cachedGames[0];
  const g = gameIdOrSlug.toLowerCase();
  return (
    cachedGames.find(c => c.gameSlug.toLowerCase() === g || c.licenseGameId.toLowerCase() === g) ||
    cachedGames.find(c => g.includes(c.gameSlug.toLowerCase()) || c.gameSlug.toLowerCase().includes(g))
  );
}

export async function getClientForSlug(gameIdOrSlug?: string): Promise<SupabaseClient | null> {
  await ensureGamesLoaded();
  const cfg = findGameConfig(gameIdOrSlug);
  return cfg ? getClientForGame(cfg) : null;
}

export async function getAllGameClients(): Promise<{ cfg: GameConfig; client: SupabaseClient }[]> {
  await ensureGamesLoaded();
  return cachedGames.filter(c => c.isActive).map(cfg => ({ cfg, client: getClientForGame(cfg) }));
}

export async function createGameConfig(
  payload: Omit<GameConfig, 'id' | 'createdAt'>
): Promise<GameConfig> {
  const row = {
    gameSlug: payload.gameSlug.trim().toLowerCase(),
    displayName: payload.displayName.trim(),
    licenseGameId: payload.licenseGameId.trim(),
    supabaseUrl: payload.supabaseUrl.trim(),
    supabaseAnonKey: payload.supabaseAnonKey.trim(),
    isActive: payload.isActive
  };

  const { data, error } = await supabaseMaster.from('GameConfig').insert([row]).select().single();
  if (error) throw error;

  const mapped = mapRow(data);
  cachedGames = [...cachedGames, mapped];
  return mapped;
}

export async function updateGameConfig(id: string, payload: Partial<GameConfig>): Promise<void> {
  const row: Record<string, any> = {};
  if (payload.displayName !== undefined) row.displayName = payload.displayName;
  if (payload.licenseGameId !== undefined) row.licenseGameId = payload.licenseGameId;
  if (payload.supabaseUrl !== undefined) row.supabaseUrl = payload.supabaseUrl;
  if (payload.supabaseAnonKey !== undefined) row.supabaseAnonKey = payload.supabaseAnonKey;
  if (payload.isActive !== undefined) row.isActive = payload.isActive;

  const { error } = await supabaseMaster.from('GameConfig').update(row).eq('id', id);
  if (error) throw error;

  const target = cachedGames.find(c => c.id === id);
  cachedGames = cachedGames.map(c => (c.id === id ? { ...c, ...payload } : c));
  if (target) clientCache.delete(target.gameSlug);
}

export async function deleteGameConfig(id: string): Promise<void> {
  const target = cachedGames.find(c => c.id === id);
  const { error } = await supabaseMaster.from('GameConfig').delete().eq('id', id);
  if (error) throw error;

  cachedGames = cachedGames.filter(c => c.id !== id);
  if (target) clientCache.delete(target.gameSlug);
}
