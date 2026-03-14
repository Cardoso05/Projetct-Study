-- EstudoIA — Schema PostgreSQL para Supabase
-- Execute este arquivo no SQL Editor do Supabase

-- Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE learning_style AS ENUM ('visual', 'auditivo', 'leitura', 'pratico');
CREATE TYPE content_format AS ENUM ('resumo', 'flashcard', 'questionario', 'mapa_mental', 'podcast');
CREATE TYPE material_type AS ENUM ('pdf', 'txt', 'srt', 'vtt', 'docx', 'imagem', 'audio', 'video');
CREATE TYPE material_status AS ENUM ('pendente', 'processando', 'concluido', 'erro');
CREATE TYPE content_type AS ENUM ('resumo', 'flashcard', 'questionario');
CREATE TYPE difficulty AS ENUM ('facil', 'medio', 'dificil');

-- ============================================================
-- PROFILES (estende auth.users do Supabase)
-- ============================================================

CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email           TEXT NOT NULL,
  name            TEXT,
  avatar_url      TEXT,
  university      TEXT,
  course          TEXT,
  semester        SMALLINT CHECK (semester BETWEEN 1 AND 12),
  shift           TEXT,
  learning_style  learning_style,
  preferred_formats content_format[] DEFAULT '{}',
  study_hours     TEXT[] DEFAULT '{}',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_profiles_email ON profiles(email);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger para criar perfil ao cadastrar usuário
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- SUBJECTS (disciplinas)
-- ============================================================

CREATE TABLE subjects (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  color      TEXT NOT NULL DEFAULT '#6366f1',
  exam_date  DATE
);

CREATE INDEX idx_subjects_user_id ON subjects(user_id);

-- ============================================================
-- MATERIALS (arquivos enviados)
-- ============================================================

CREATE TABLE materials (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id     UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title          TEXT NOT NULL,
  type           material_type NOT NULL,
  storage_path   TEXT NOT NULL,
  status         material_status NOT NULL DEFAULT 'pendente',
  extracted_text TEXT,
  error_message  TEXT,
  metadata       JSONB NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_materials_user_id ON materials(user_id);
CREATE INDEX idx_materials_status ON materials(status);
CREATE INDEX idx_materials_user_status ON materials(user_id, status);

CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON materials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- CONTENT_ITEMS (conteúdo gerado pela IA)
-- ============================================================

CREATE TABLE content_items (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  material_id  UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  subject_id   UUID REFERENCES subjects(id) ON DELETE SET NULL,
  type         content_type NOT NULL,
  title        TEXT NOT NULL,
  body         JSONB NOT NULL DEFAULT '{}',
  is_edited    BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_content_items_user_id ON content_items(user_id);
CREATE INDEX idx_content_items_material_id ON content_items(material_id);
CREATE INDEX idx_content_items_type ON content_items(type);

CREATE TRIGGER content_items_updated_at
  BEFORE UPDATE ON content_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- STUDY_SESSIONS (histórico de estudos)
-- ============================================================

CREATE TABLE study_sessions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content_item_id  UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  card_index       SMALLINT,
  confidence       difficulty,
  correct          BOOLEAN,
  duration_seconds INTEGER
);

CREATE INDEX idx_study_sessions_user_id ON study_sessions(user_id);
CREATE INDEX idx_study_sessions_content_item ON study_sessions(content_item_id);
CREATE INDEX idx_study_sessions_created_at ON study_sessions(created_at DESC);

-- ============================================================
-- REVIEW_SCHEDULES (revisão espaçada)
-- ============================================================

CREATE TABLE review_schedules (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content_item_id  UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  scheduled_date   DATE NOT NULL,
  interval_days    SMALLINT NOT NULL DEFAULT 1,
  completed        BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at     TIMESTAMPTZ
);

CREATE INDEX idx_review_schedules_user_date ON review_schedules(user_id, scheduled_date);
CREATE INDEX idx_review_schedules_pending ON review_schedules(user_id, completed, scheduled_date)
  WHERE completed = FALSE;

CREATE TRIGGER review_schedules_updated_at
  BEFORE UPDATE ON review_schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- PUSH_SUBSCRIPTIONS (web push)
-- ============================================================

CREATE TABLE push_subscriptions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL
);

CREATE INDEX idx_push_subscriptions_user_id ON push_subscriptions(user_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_own" ON profiles
  FOR ALL USING (auth.uid() = id);

-- Subjects
CREATE POLICY "subjects_own" ON subjects
  FOR ALL USING (auth.uid() = user_id);

-- Materials
CREATE POLICY "materials_own" ON materials
  FOR ALL USING (auth.uid() = user_id);

-- Content Items
CREATE POLICY "content_items_own" ON content_items
  FOR ALL USING (auth.uid() = user_id);

-- Study Sessions
CREATE POLICY "study_sessions_own" ON study_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Review Schedules
CREATE POLICY "review_schedules_own" ON review_schedules
  FOR ALL USING (auth.uid() = user_id);

-- Push Subscriptions
CREATE POLICY "push_subscriptions_own" ON push_subscriptions
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'materials',
  'materials',
  FALSE,
  104857600, -- 100MB
  ARRAY[
    'application/pdf',
    'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'video/mp4',
    'video/webm',
    'text/vtt',
    'application/x-subrip'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "materials_storage_own" ON storage.objects;
CREATE POLICY "materials_storage_own" ON storage.objects
  FOR ALL USING (
    bucket_id = 'materials' AND auth.uid()::text = (storage.foldername(name))[1]
  );
