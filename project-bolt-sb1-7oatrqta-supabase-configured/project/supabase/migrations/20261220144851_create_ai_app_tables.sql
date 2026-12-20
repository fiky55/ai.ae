/*
# Create ai.ae app tables (single-user personal dashboard, no auth screen)

1. Plain-English explanation
   This app is a personal AI dashboard ("ai.ae") used by its owner without a
   sign-in screen. All tables are therefore shared/single-tenant: any visitor
   of the site sees the same saved prompts, chats and generation history.

2. New Tables
- `prompts`: saved prompt library
  - `id` (uuid, primary key)
  - `title` (text, not null): display name
  - `content` (text, not null): the prompt body
  - `category` (text, not null, default 'image'): one of image | video | horor | aksi | cerita | lainnya
  - `created_at`, `updated_at` (timestamps)

- `chat_sessions`: one row per AI conversation
  - `id` (uuid, primary key)
  - `title` (text, not null, default 'Percakapan baru')
  - `created_at`, `updated_at` (timestamps)

- `chat_messages`: messages inside a session
  - `id` (uuid, primary key)
  - `session_id` (uuid, not null, references chat_sessions, cascade delete)
  - `role` (text, not null): 'user' | 'assistant'
  - `content` (text, not null)
  - `created_at` (timestamp)

- `generations`: history for images and videos
  - `id` (uuid, primary key)
  - `kind` (text, not null): 'image' | 'video'
  - `prompt` (text, not null)
  - `style` (text, nullable): selected style, e.g. realistis/anime/sinematik
  - `result_url` (text, not null): URL of generated media
  - `created_at` (timestamp)

3. Security
- RLS ENABLED on all four tables.
- Grant SELECT/INSERT/UPDATE/DELETE to anon + authenticated (no-auth app).
- Policies USING/WITH CHECK (true) because the data is intentionally
  shared for this personal, no-login app.
*/

CREATE TABLE IF NOT EXISTS prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'image',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'Percakapan baru',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  prompt text NOT NULL,
  style text,
  result_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON prompts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON generations TO anon, authenticated;

DROP POLICY IF EXISTS "public_select_prompts" ON prompts;
CREATE POLICY "public_select_prompts" ON prompts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_prompts" ON prompts;
CREATE POLICY "public_insert_prompts" ON prompts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_prompts" ON prompts;
CREATE POLICY "public_update_prompts" ON prompts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_prompts" ON prompts;
CREATE POLICY "public_delete_prompts" ON prompts FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_chat_sessions" ON chat_sessions;
CREATE POLICY "public_select_chat_sessions" ON chat_sessions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_chat_sessions" ON chat_sessions;
CREATE POLICY "public_insert_chat_sessions" ON chat_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_chat_sessions" ON chat_sessions;
CREATE POLICY "public_update_chat_sessions" ON chat_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_chat_sessions" ON chat_sessions;
CREATE POLICY "public_delete_chat_sessions" ON chat_sessions FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_chat_messages" ON chat_messages;
CREATE POLICY "public_select_chat_messages" ON chat_messages FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_chat_messages" ON chat_messages;
CREATE POLICY "public_insert_chat_messages" ON chat_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_chat_messages" ON chat_messages;
CREATE POLICY "public_update_chat_messages" ON chat_messages FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_chat_messages" ON chat_messages;
CREATE POLICY "public_delete_chat_messages" ON chat_messages FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_select_generations" ON generations;
CREATE POLICY "public_select_generations" ON generations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_generations" ON generations;
CREATE POLICY "public_insert_generations" ON generations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_generations" ON generations;
CREATE POLICY "public_update_generations" ON generations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_generations" ON generations;
CREATE POLICY "public_delete_generations" ON generations FOR DELETE TO anon, authenticated USING (true);