import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const { data, error } = await supabase
      .from('subjects')
      .select('id, name, color, exam_date, created_at')
      .eq('user_id', user.id)
      .order('name');

    if (error) {
      console.error('[api/subjects GET]', error);
      return NextResponse.json({
        error: error.message,
        hint: process.env.NODE_ENV === 'development' ? 'Verifique se executou o schema SQL no Supabase (supabase/schema.sql)' : undefined,
      }, { status: 500 });
    }
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('[api/subjects GET]', err);
    return NextResponse.json({
      error: err.message || 'Erro interno',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await request.json();
    const { name, color, examDate } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Nome é obrigatório' }, { status: 400 });
    }

    const { data: subject, error } = await supabase
      .from('subjects')
      .insert({
        user_id: user.id,
        name: name.trim(),
        color: color || '#6366f1',
        exam_date: examDate || null,
      })
      .select()
      .single();

    if (error) {
      console.error('[api/subjects POST]', error);
      return NextResponse.json({
        error: error.message,
        hint: process.env.NODE_ENV === 'development' ? 'Execute o schema SQL no Supabase (supabase/schema.sql)' : undefined,
      }, { status: 500 });
    }
    return NextResponse.json(subject, { status: 201 });
  } catch (err: any) {
    console.error('[api/subjects POST]', err);
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}
