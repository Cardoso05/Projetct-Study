import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { formatReviewDate } from '@/lib/spaced-rep/intervals';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');
  const year = searchParams.get('year');

  let query = supabase
    .from('review_schedules')
    .select('*, content_items(title, type, materials(title))')
    .eq('user_id', user.id)
    .eq('completed', false)
    .order('scheduled_date');

  if (month && year) {
    const startDate = `${year}-${month.padStart(2, '0')}-01`;
    const endDate = new Date(parseInt(year), parseInt(month), 0)
      .toISOString()
      .split('T')[0];
    query = query.gte('scheduled_date', startDate).lte('scheduled_date', endDate);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ schedules: data });
}

export async function GET_today(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const today = formatReviewDate(new Date());

  const { data } = await supabase
    .from('review_schedules')
    .select('*, content_items(title, type, subjects(name, color))')
    .eq('user_id', user.id)
    .eq('completed', false)
    .lte('scheduled_date', today)
    .order('scheduled_date');

  return NextResponse.json({ schedules: data });
}
