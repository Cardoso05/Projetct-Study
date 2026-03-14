-- Cria o bucket 'materials' no Supabase Storage
-- Execute no Supabase Dashboard: SQL Editor → New query → Cole e execute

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
);

-- Política RLS: usuário só acessa arquivos em sua pasta {user_id}/
DROP POLICY IF EXISTS "materials_storage_own" ON storage.objects;
CREATE POLICY "materials_storage_own" ON storage.objects
  FOR ALL USING (
    bucket_id = 'materials' AND auth.uid()::text = (storage.foldername(name))[1]
  );
