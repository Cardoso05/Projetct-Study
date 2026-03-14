import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('review_schedules')
    .select('*, content_items(id, title, type, subjects(name, color))')
    .eq('user_id', user.id)
    .eq('completed', false)
    .lte('scheduled_date', today)
    .order('scheduled_date');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ schedules: data });
}
