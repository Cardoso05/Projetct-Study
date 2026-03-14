import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { enqueueProcessing } from '@/lib/bullmq/queues';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

    const { data: material, error: fetchError } = await supabase
      .from('materials')
      .select('id, user_id, subject_id, title, type, storage_path, status')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !material) {
      return NextResponse.json({ error: 'Material não encontrado' }, { status: 404 });
    }

    await supabase
      .from('materials')
      .update({ status: 'pendente', error_message: null })
      .eq('id', id)
      .eq('user_id', user.id);

    await enqueueProcessing(
      {
        materialId: material.id,
        userId: material.user_id,
        type: material.type as any,
        storagePath: material.storage_path,
        title: material.title,
        subjectId: material.subject_id ?? undefined,
      },
      { jobId: `material-${material.id}-${Date.now()}` }
    );

    return NextResponse.json({ success: true, material: { ...material, status: 'pendente' } });
  } catch (err: any) {
    console.error('[api/materials/reprocess]', err);
    return NextResponse.json({
      error: err.message || 'Erro ao reprocessar. Verifique Redis (REDIS_URL).',
    }, { status: 500 });
  }
}
