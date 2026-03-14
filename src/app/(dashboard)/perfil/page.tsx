import { createClient } from '@/lib/supabase/server';
import { PerfilClient } from './perfil-client';

export default async function PerfilPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: profile }, { data: stats }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user!.id).single(),
    supabase.rpc('get_user_stats' as any, { p_user_id: user!.id }).single().catch(() => ({ data: null })),
  ]);

  const { count: materialsCount } = await supabase
    .from('materials')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user!.id)
    .eq('status', 'concluido');

  const { count: sessionsCount } = await supabase
    .from('study_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user!.id);

  return (
    <PerfilClient
      profile={profile}
      materialsCount={materialsCount || 0}
      sessionsCount={sessionsCount || 0}
    />
  );
}
