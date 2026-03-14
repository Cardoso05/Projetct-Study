import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { MaterialDetailClient } from './material-detail-client';

export default async function MaterialDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: material }, { data: contentItems }] = await Promise.all([
    supabase
      .from('materials')
      .select('*, subjects(name, color)')
      .eq('id', params.id)
      .eq('user_id', user!.id)
      .single(),
    supabase
      .from('content_items')
      .select('*')
      .eq('material_id', params.id)
      .eq('user_id', user!.id)
      .order('type'),
  ]);

  if (!material) notFound();

  return <MaterialDetailClient material={material} contentItems={contentItems || []} />;
}
