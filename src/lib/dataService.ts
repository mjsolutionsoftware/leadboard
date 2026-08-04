import { getClientForSlug, findGameConfig, loadGames } from './gameRegistry';

export interface LeaderboardEntry {
  rank?: number;
  id: string;
  name: string;
  handphone: string;
  organization?: string;
  score?: number;
  total_time_taken?: number;
  time_ms?: number;
  moves?: number;
  stage?: number;
  created_at: string;
  game_type?: string;
}

export interface LeaderboardResetLog {
  id: string;
  tableName: string;
  deletedCount: number;
  reason: string;
  resetBy: string;
  createdAt: string;
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type GameId = string;

export interface GameMeta {
  id: GameId;
  name: string;
  dbName: string;
  licenseGameId: string;
}

export let GAMES: GameMeta[] = [];

export async function refreshGames(): Promise<GameMeta[]> {
  const cfgs = await loadGames();
  GAMES = cfgs
    .filter(c => c.isActive)
    .map(c => ({
      id: c.gameSlug,
      name: c.displayName,
      dbName: `${c.displayName} Database`,
      licenseGameId: c.licenseGameId
    }));
  return GAMES;
}

export function mapGameIdToLicenseGame(gameId: GameId): string {
  const cfg = findGameConfig(gameId);
  return cfg?.licenseGameId || gameId;
}

export function formatToWIB(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    return `${formatter.format(date)} WIB`;
  } catch (error) {
    return dateString;
  }
}

async function querySupabaseTable(supabaseClient: any, possibleTables: string[], start: string | null, end: string | null) {
  let lastError = null;

  for (const tableName of possibleTables) {
    try {
      let query = supabaseClient.from(tableName).select('*');

      if (start) {
        query = query.gte('created_at', start);
      }
      if (end) {
        query = query.lte('created_at', end);
      }

      const { data, error } = await query;

      if (!error && data) {
        return { data, tableName };
      }
      lastError = error;
    } catch (e) {
      lastError = e;
    }
  }

  throw lastError || new Error('None of the database tables were found or could be accessed');
}

export async function deleteLeaderboardData(
  game: GameId,
  tableName: string,
  reason: string,
  resetBy: string = 'Admin'
): Promise<{ error?: string; deletedCount?: number }> {
  const client = await getClientForSlug(game);
  if (!client) {
    return { error: `Game "${game}" belum terdaftar di GameConfig.` };
  }
  if (!tableName || tableName === 'None') {
    return { error: 'Tabel data untuk game ini tidak ditemukan.' };
  }

  try {
    // Hitung dulu berapa baris yang ada sebelum dihapus, supaya kita bisa
    // deteksi kalau DELETE "berhasil" tapi sebenarnya 0 baris kehapus
    // (biasanya karena RLS policy di tabel belum punya policy untuk DELETE).
    const { count: beforeCount } = await client
      .from(tableName)
      .select('id', { count: 'exact', head: true });

    const { data: deletedRows, error } = await client
      .from(tableName)
      .delete()
      .not('id', 'is', null)
      .select('id');

    if (error) {
      return { error: error.message };
    }

    const deletedCount = deletedRows?.length ?? 0;

    if ((beforeCount ?? 0) > 0 && deletedCount === 0) {
      return {
        error:
          `Data tidak terhapus (0 baris). Kemungkinan besar tabel "${tableName}" di Supabase belum punya ` +
          `RLS policy untuk DELETE. Tambahkan policy DELETE di SQL Editor Supabase project game ini, contoh: ` +
          `CREATE POLICY "Allow public delete access" ON public.${tableName} FOR DELETE USING (true);`
      };
    }

    // Catat ke audit log — sama seperti audit log reset hardware (DeviceResetLog).
    // Kalau tabel "LeaderboardResetLog" belum ada / gagal ditulis, ini tidak
    // menggagalkan proses reset (data sudah kadung terhapus), cukup dicatat di console.
    try {
      await client.from('LeaderboardResetLog').insert([
        {
          id: generateUUID(),
          tableName,
          deletedCount,
          reason: reason?.trim() || '-',
          resetBy,
          createdAt: new Date().toISOString()
        }
      ]);
    } catch (logErr) {
      console.error('Gagal menulis LeaderboardResetLog:', logErr);
    }

    return { deletedCount };
  } catch (error: any) {
    return { error: error?.message || 'Gagal menghapus data leaderboard.' };
  }
}

export async function fetchLeaderboardResetLogs(game: GameId): Promise<LeaderboardResetLog[]> {
  const client = await getClientForSlug(game);
  if (!client) return [];

  try {
    const { data, error } = await client
      .from('LeaderboardResetLog')
      .select('*')
      .order('createdAt', { ascending: false });

    if (error || !data) return [];

    return data.map((item: any) => ({
      id: item.id || generateUUID(),
      tableName: item.tableName || item.table_name || 'leaderboard',
      deletedCount: item.deletedCount ?? item.deleted_count ?? 0,
      reason: item.reason || '-',
      resetBy: item.resetBy || item.reset_by || 'Admin',
      createdAt: item.createdAt || item.created_at || new Date().toISOString()
    }));
  } catch {
    return [];
  }
}

export async function fetchLeaderboardData(
  game: GameId,
  startDate?: string | null,
  endDate?: string | null
): Promise<{ data: LeaderboardEntry[]; activeTable: string; error?: string }> {
  const client = await getClientForSlug(game);
  const tables = ['leaderboard', 'scores', 'player_scores', 'game_scores', 'users', 'players'];

  if (!client) {
    return { data: [], activeTable: 'None', error: `Game "${game}" belum terdaftar di GameConfig.` };
  }

  const startISO = startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : null;
  const endISO = endDate ? new Date(`${endDate}T23:59:59.999Z`).toISOString() : null;

  try {
    const { data: rawData, tableName } = await querySupabaseTable(client, tables, startISO, endISO);

    let normalizedData: LeaderboardEntry[] = rawData.map((item: any) => {
      const name = item.player_name || item.name || item.username || item.player_id || 'Unknown Player';
      const handphone = item.player_handphone || item.handphone || item.whatsapp || item.phone || item.telepon || '-';
      const organization = item.organization || item.player_organization || item.org || '-';
      const created_at = item.created_at || item.play_time || item.timestamp || item.updated_at || new Date().toISOString();
      const game_type = item.game_type || item.game_mode || item.type || item.mode || item.device || item.device_type || '';

      const entry: LeaderboardEntry = {
        id: item.id || Math.random().toString(36).substr(2, 9),
        name,
        handphone,
        organization,
        created_at,
        game_type
      };

      if (game === 'memory') {
        entry.time_ms = typeof item.time_ms !== 'undefined' ? item.time_ms : (item.duration || item.time_taken || 999999);
        entry.moves = typeof item.moves !== 'undefined' ? item.moves : (item.total_moves || 0);
        entry.stage = typeof item.stage !== 'undefined' ? item.stage : (item.level || 1);
      } else {
        entry.score = typeof item.score !== 'undefined' ? item.score : (item.points || item.value || 0);
        if (typeof item.total_time_taken !== 'undefined') {
          entry.total_time_taken = item.total_time_taken;
        }
      }

      return entry;
    });

    if (game === 'catch-standard') {
      const hasGameTypeMarkers = normalizedData.some(d => d.game_type && d.game_type.trim().length > 0);

      if (hasGameTypeMarkers) {
        normalizedData = normalizedData.filter(d => {
          const typeLower = (d.game_type || '').toLowerCase();
          return typeLower.includes('standard') || typeLower.includes('desktop') || typeLower.includes('pc') || !typeLower.includes('touch');
        });
      }
    }

    if (game === 'memory') {
      normalizedData.sort((a, b) => {
        const timeA = a.time_ms ?? 999999;
        const timeB = b.time_ms ?? 999999;
        if (timeA !== timeB) return timeA - timeB;

        const movesA = a.moves ?? 999;
        const movesB = b.moves ?? 999;
        if (movesA !== movesB) return movesA - movesB;

        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });
    } else if (game === 'quiz') {
      normalizedData.sort((a, b) => {
        const scoreA = a.score ?? 0;
        const scoreB = b.score ?? 0;
        if (scoreB !== scoreA) return scoreB - scoreA;

        const timeA = a.total_time_taken ?? 999999;
        const timeB = b.total_time_taken ?? 999999;
        if (timeA !== timeB) return timeA - timeB;

        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });
    } else {
      normalizedData.sort((a, b) => {
        const scoreA = a.score ?? 0;
        const scoreB = b.score ?? 0;
        if (scoreB !== scoreA) return scoreB - scoreA;

        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });
    }

    const rankedData = normalizedData.map((item, index) => ({
      ...item,
      rank: index + 1
    }));

    return { data: rankedData, activeTable: tableName };
  } catch (error: any) {
    console.error(`Error fetching leaderboard for game ${game}:`, error);
    return {
      data: [],
      activeTable: 'None',
      error: error?.message || 'Failed to connect to the database. Please check if the tables exist and RLS policies are enabled.'
    };
  }
}
