import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get('subjectId');

  let query = supabase
    .from('materials')
    .select('*, subjects(name, color)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (subjectId) query = query.eq('subject_id', subjectId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ materials: data });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

  const { data: material } = await supabase
    .from('materials')
    .select('storage_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (material) {
    await supabase.storage.from('materials').remove([material.storage_path]);
  }

  await supabase.from('materials').delete().eq('id', id).eq('user_id', user.id);
  return NextResponse.json({ success: true });
}
