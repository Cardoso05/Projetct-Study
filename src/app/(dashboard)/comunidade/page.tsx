import { createClient } from '@/lib/supabase/server';
import { Card, CardContent } from '@/components/ui/card';

export default async function ComunidadePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('university, course')
    .eq('id', user!.id)
    .single();

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-foreground">Comunidade</h1>
        {profile?.university && profile?.course ? (
          <p className="text-muted-foreground mt-1">
            {profile.university} — {profile.course}
          </p>
        ) : (
          <p className="text-muted-foreground mt-1">Complete seu perfil para ver sua comunidade</p>
        )}
      </div>

      <div className="bg-accent rounded-2xl border border-primary/20 p-8 text-center">
        <div className="text-5xl mb-4">🚀</div>
        <h2 className="font-display font-bold text-xl text-foreground mb-2">
          Comunidade em breve!
        </h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Feed de materiais compartilhados por colegas do seu curso, sistema de reputação
          e grupos de estudo estão em desenvolvimento. Fase 2 do roadmap.
        </p>
        <div className="grid grid-cols-3 gap-4 mt-8 text-left">
          {[
            { icon: '📤', label: 'Compartilhar materiais', desc: 'Publique seus resumos e flashcards' },
            { icon: '⭐', label: 'Sistema de reputação', desc: 'Upvotes em materiais de qualidade' },
            { icon: '💬', label: 'Grupos de estudo', desc: 'Chat por matéria e disciplina' },
          ].map((f) => (
            <div key={f.label} className="bg-card rounded-xl border border-border p-4">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="font-medium text-sm text-foreground">{f.label}</div>
              <div className="text-xs text-muted-foreground mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
