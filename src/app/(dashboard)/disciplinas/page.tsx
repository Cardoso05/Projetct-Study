import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { DisciplinasClient } from './disciplinas-client';

export default async function DisciplinasPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: subjects } = await supabase
    .from('subjects')
    .select('id, name, color, exam_date, created_at')
    .eq('user_id', user.id)
    .order('name');

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-foreground">Disciplinas</h1>
        <p className="text-muted-foreground mt-1">
          Crie disciplinas para organizar seus materiais por matéria.
        </p>
      </div>
      <DisciplinasClient initialSubjects={subjects || []} />
    </div>
  );
}
