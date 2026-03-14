import { createClient } from '@/lib/supabase/server';
import { CalendarioClient } from './calendario-client';

export default async function CalendarioPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const today = new Date().toISOString().split('T')[0];

  const [{ data: todaySchedules }, { data: upcoming }] = await Promise.all([
    supabase
      .from('review_schedules')
      .select('*, content_items(id, title, type, subjects(name, color))')
      .eq('user_id', user!.id)
      .eq('completed', false)
      .lte('scheduled_date', today)
      .order('scheduled_date'),
    supabase
      .from('review_schedules')
      .select('*, content_items(id, title, type, subjects(name, color))')
      .eq('user_id', user!.id)
      .eq('completed', false)
      .gt('scheduled_date', today)
      .order('scheduled_date')
      .limit(10),
  ]);

  return (
    <CalendarioClient
      todaySchedules={todaySchedules || []}
      upcomingSchedules={upcoming || []}
    />
  );
}
