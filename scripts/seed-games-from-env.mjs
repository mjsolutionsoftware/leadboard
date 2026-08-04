import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env.local');

function loadEnvLocal(path) {
  const env = {};
  if (!existsSync(path)) return env;
  const content = readFileSync(path, 'utf-8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const env = loadEnvLocal(envPath);
const masterUrl = env.NEXT_PUBLIC_SUPABASE_URL_MASTER;
const masterKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY_MASTER;

if (!masterUrl || !masterKey) {
  console.error('NEXT_PUBLIC_SUPABASE_URL_MASTER / NEXT_PUBLIC_SUPABASE_ANON_KEY_MASTER belum diisi di .env.local');
  process.exit(1);
}

const master = createClient(masterUrl, masterKey);

const games = [
  { gameSlug: 'mole', displayName: 'Whac a Mole', licenseGameId: 'Whac-A-Mole', urlEnv: 'NEXT_PUBLIC_SUPABASE_URL_MOLE', keyEnv: 'NEXT_PUBLIC_SUPABASE_ANON_KEY_MOLE' },
  { gameSlug: 'memory', displayName: 'Memory Card', licenseGameId: 'Memory-Card', urlEnv: 'NEXT_PUBLIC_SUPABASE_URL_MEMORY', keyEnv: 'NEXT_PUBLIC_SUPABASE_ANON_KEY_MEMORY' },
  { gameSlug: 'quiz', displayName: 'Quiz Game', licenseGameId: 'Quiz-Game', urlEnv: 'NEXT_PUBLIC_SUPABASE_URL_QUIZ', keyEnv: 'NEXT_PUBLIC_SUPABASE_ANON_KEY_QUIZ' },
  { gameSlug: 'catch-standard', displayName: 'Catch Game (Sensor & Touch)', licenseGameId: 'Catch', urlEnv: 'NEXT_PUBLIC_SUPABASE_URL_CATCH', keyEnv: 'NEXT_PUBLIC_SUPABASE_ANON_KEY_CATCH' },
  { gameSlug: 'scream', displayName: 'Scream Challenge', licenseGameId: 'Scream', urlEnv: 'NEXT_PUBLIC_SUPABASE_URL_SCREAM', keyEnv: 'NEXT_PUBLIC_SUPABASE_ANON_KEY_SCREAM' }
];

for (const g of games) {
  const url = env[g.urlEnv];
  const key = env[g.keyEnv];
  if (!url || !key) {
    console.warn(`skip ${g.gameSlug}: ${g.urlEnv} / ${g.keyEnv} kosong`);
    continue;
  }

  const { error } = await master.from('GameConfig').upsert(
    {
      gameSlug: g.gameSlug,
      displayName: g.displayName,
      licenseGameId: g.licenseGameId,
      supabaseUrl: url,
      supabaseAnonKey: key,
      isActive: true
    },
    { onConflict: 'gameSlug' }
  );

  if (error) {
    console.error(`gagal seed ${g.gameSlug}:`, error.message);
  } else {
    console.log(`seeded ${g.gameSlug}`);
  }
}
