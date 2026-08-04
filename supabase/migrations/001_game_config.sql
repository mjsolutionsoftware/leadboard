CREATE TABLE IF NOT EXISTS public."GameConfig" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "gameSlug" TEXT UNIQUE NOT NULL,
  "displayName" TEXT NOT NULL,
  "licenseGameId" TEXT NOT NULL,
  "supabaseUrl" TEXT NOT NULL,
  "supabaseAnonKey" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gameconfig_active ON public."GameConfig" ("isActive");

ALTER TABLE public."GameConfig" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON public."GameConfig";
CREATE POLICY "Allow public read access" ON public."GameConfig" FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public write access" ON public."GameConfig";
CREATE POLICY "Allow public write access" ON public."GameConfig" FOR ALL USING (true) WITH CHECK (true);
