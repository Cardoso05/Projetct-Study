'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getInitials } from '@/lib/utils';
import { useRouter } from 'next/navigation';

type Profile = {
  id: string;
  name: string | null;
  email: string;
  university: string | null;
  course: string | null;
  semester: number | null;
  shift: string | null;
  learning_style: string | null;
  preferred_formats: string[];
};

interface Props {
  profile: Profile | null;
  materialsCount: number;
  sessionsCount: number;
}

export function PerfilClient({ profile, materialsCount, sessionsCount }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState(profile?.name || '');
  const [university, setUniversity] = useState(profile?.university || '');
  const [course, setCourse] = useState(profile?.course || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await supabase.from('profiles').update({ name, university, course }).eq('id', profile!.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    router.refresh();
  }

  const initials = getInitials(name || profile?.email || 'U');

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-foreground">Perfil</h1>
        <p className="text-muted-foreground mt-1">Gerencie suas informações e preferências</p>
      </div>

      {/* Avatar + stats */}
      <div className="flex items-center gap-6 mb-8">
        <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center text-white font-display font-bold text-2xl flex-shrink-0">
          {initials}
        </div>
        <div className="flex-1">
          <h2 className="font-display font-bold text-xl text-foreground">
            {name || profile?.email}
          </h2>
          <p className="text-muted-foreground text-sm">{profile?.email}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <div className="font-display text-3xl font-bold text-primary">{materialsCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Materiais processados</div>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <div className="font-display text-3xl font-bold text-primary">{sessionsCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Sessões de estudo</div>
        </div>
      </div>

      {/* Edit form */}
      <Card>
        <CardHeader>
          <CardTitle>Informações pessoais</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome completo"
            />
            <Input
              label="Universidade"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="Ex: USP, UNICAMP..."
            />
            <Input
              label="Curso"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Ex: Engenharia de Software..."
            />
            <div className="flex items-center gap-3">
              <Button type="submit" loading={saving}>
                Salvar alterações
              </Button>
              {saved && (
                <span className="text-sm text-green-600 animate-fade-in">✅ Salvo!</span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Estilo de aprendizado */}
      <div className="mt-6 bg-accent rounded-xl border border-primary/20 p-5">
        <h3 className="font-display font-semibold text-foreground mb-1">
          Estilo de aprendizado
        </h3>
        <p className="text-sm text-muted-foreground mb-2">
          {profile?.learning_style
            ? { visual: '👁️ Visual', auditivo: '🎧 Auditivo', leitura: '📖 Leitura/Escrita', pratico: '✍️ Prático' }[profile.learning_style] || profile.learning_style
            : 'Não definido'}
        </p>
        <p className="text-xs text-muted-foreground">
          Para alterar, acesse o fluxo de onboarding novamente.
        </p>
      </div>
    </div>
  );
}
