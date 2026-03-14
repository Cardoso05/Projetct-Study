import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { enqueueProcessing } from '@/lib/bullmq/queues';

const ALLOWED_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/vtt': 'vtt',
  'application/x-subrip': 'srt',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/jpeg': 'imagem',
  'image/png': 'imagem',
  'image/webp': 'imagem',
  'audio/mpeg': 'audio',
  'audio/wav': 'audio',
  'audio/ogg': 'audio',
  'video/mp4': 'video',
  'video/webm': 'video',
};

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    // Garante que o perfil existe (usuários criados antes do trigger podem não ter)
    await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: user.email ?? '',
        name: user.user_metadata?.full_name ?? null,
        avatar_url: user.user_metadata?.avatar_url ?? null,
      },
      { onConflict: 'id' }
    );

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const subjectId = formData.get('subjectId') as string | null;
    const ocrText = formData.get('ocrText') as string | null;

    if (!file || !title) {
      return NextResponse.json({ error: 'Arquivo e título são obrigatórios' }, { status: 400 });
    }

    const materialType = ALLOWED_TYPES[file.type];
    if (!materialType) {
      return NextResponse.json({ error: 'Tipo de arquivo não suportado' }, { status: 400 });
    }

    const fileExt = file.name.split('.').pop() || materialType;
    const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

    // Para imagens com OCR já processado no cliente, armazenar o texto diretamente
    let uploadBuffer: Buffer;
    if (materialType === 'imagem' && ocrText) {
      uploadBuffer = Buffer.from(ocrText, 'utf-8');
    } else {
      const arrayBuffer = await file.arrayBuffer();
      uploadBuffer = Buffer.from(arrayBuffer);
    }

    const { error: storageError } = await supabase.storage
      .from('materials')
      .upload(storagePath, uploadBuffer, {
        contentType: materialType === 'imagem' && ocrText ? 'text/plain' : file.type,
        upsert: false,
      });

    if (storageError) {
      console.error('[api/materials/upload] storage:', storageError);
      return NextResponse.json({
        error: 'Erro no storage: ' + storageError.message,
        hint: process.env.NODE_ENV === 'development'
          ? 'Crie o bucket "materials" no Supabase Storage (supabase/schema.sql)'
          : undefined,
      }, { status: 500 });
    }

    const { data: material, error: dbError } = await supabase
      .from('materials')
      .insert({
        user_id: user.id,
        subject_id: subjectId || null,
        title,
        type: materialType as any,
        storage_path: storagePath,
        status: 'pendente',
        metadata: { original_name: file.name, size: file.size, mime: file.type },
      })
      .select()
      .single();

    if (dbError || !material) {
      console.error('[api/materials/upload] db:', dbError);
      return NextResponse.json({
        error: 'Erro ao salvar: ' + (dbError?.message || ''),
        hint: process.env.NODE_ENV === 'development'
          ? 'Execute o schema SQL no Supabase (supabase/schema.sql)'
          : undefined,
      }, { status: 500 });
    }

    try {
      await enqueueProcessing({
        materialId: material.id,
        userId: user.id,
        type: materialType as any,
        storagePath,
        title,
        subjectId: subjectId || undefined,
      });
    } catch (queueError: any) {
      console.error('[api/materials/upload] queue:', queueError);
      return NextResponse.json({
        error: 'Erro na fila de processamento. Verifique se o Redis está rodando (REDIS_URL).',
      }, { status: 500 });
    }

    return NextResponse.json({ material }, { status: 201 });
  } catch (err: any) {
    console.error('[api/materials/upload]', err);
    return NextResponse.json({
      error: err.message || 'Erro inesperado no upload',
    }, { status: 500 });
  }
}
