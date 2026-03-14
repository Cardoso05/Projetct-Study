import { createClient } from '@/lib/supabase/server';
import { BibliotecaClient } from './biblioteca-client';

export default async function BibliotecaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: materials }, { data: subjects }, { data: profile }] = await Promise.all([
    supabase
      .from('materials')
      .select('*, subjects(name, color)')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('subjects')
      .select('*')
      .eq('user_id', user!.id)
      .order('name'),
    supabase
      .from('profiles')
      .select('name, university, course')
      .eq('id', user!.id)
      .single(),
  ]);

  return (
    <BibliotecaClient
      initialMaterials={materials || []}
      subjects={subjects || []}
      profile={profile}
    />
  );
}
