'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { UploadModal } from '@/components/upload/upload-modal';
import { formatRelativeDate, truncate } from '@/lib/utils';
import { useRouter } from 'next/navigation';

type Material = {
  id: string;
  title: string;
  type: string;
  status: string;
  created_at: string;
  subjects?: { name: string; color: string } | null;
};

type Subject = { id: string; name: string; color: string };
type Profile = { name: string | null; university: string | null; course: string | null } | null;

const TYPE_ICONS: Record<string, string> = {
  pdf: '📄', txt: '📝', srt: '📜', vtt: '📜', docx: '📃',
  imagem: '🖼️', audio: '🎵', video: '🎬',
};

const STATUS_VARIANT: Record<string, 'default' | 'warning' | 'success' | 'destructive'> = {
  pendente: 'warning', processando: 'warning', concluido: 'success', erro: 'destructive',
};

const STATUS_LABELS: Record<string, string> = {
  pendente: 'Na fila', processando: 'Processando', concluido: 'Pronto', erro: 'Erro',
};

interface Props {
  initialMaterials: Material[];
  subjects: Subject[];
  profile: Profile;
}

export function BibliotecaClient({ initialMaterials, subjects, profile }: Props) {
  const router = useRouter();
  const [materials, setMaterials] = useState(initialMaterials);
  const [showUpload, setShowUpload] = useState(false);
  const [filterSubject, setFilterSubject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [reprocessing, setReprocessing] = useState<string | null>(null);

  function handleSuccess() {
    router.refresh();
  }

  async function handleReprocess(material: Material) {
    setReprocessing(material.id);
    try {
      const res = await fetch(`/api/materials/reprocess?id=${material.id}`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao reprocessar');
      setMaterials((prev) =>
        prev.map((m) => (m.id === material.id ? { ...m, status: 'pendente' } : m))
      );
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Erro ao reprocessar');
    } finally {
      setReprocessing(null);
    }
  }

  const filtered = materials.filter((m) => {
    if (filterSubject && (m.subjects as any)?.id !== filterSubject) return false;
    if (filterStatus && m.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Biblioteca</h1>
          {profile?.course && (
            <p className="text-sm text-muted-foreground mt-1">
              {profile.university} — {profile.course}
            </p>
          )}
        </div>
        <Button onClick={() => setShowUpload(true)}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Novo material
        </Button>
      </div>

      {/* Stats rápidos */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Materiais', value: materials.length, icon: '📚' },
          { label: 'Prontos', value: materials.filter((m) => m.status === 'concluido').length, icon: '✅' },
          { label: 'Disciplinas', value: subjects.length, icon: '🗂️' },
          { label: 'Esta semana', value: materials.filter((m) => {
            const d = new Date(m.created_at);
            const now = new Date();
            return (now.getTime() - d.getTime()) < 7 * 86400000;
          }).length, icon: '📅' },
        ].map((stat) => (
          <div key={stat.label} className="bg-card rounded-xl border border-border p-4">
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="font-display text-2xl font-bold text-foreground">{stat.value}</div>
            <div className="text-xs text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Todas as disciplinas</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-9 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Todos os status</option>
          <option value="concluido">Prontos</option>
          <option value="processando">Processando</option>
          <option value="pendente">Na fila</option>
          <option value="erro">Com erro</option>
        </select>
      </div>

      {/* Materials list */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">📚</div>
          <h3 className="font-display font-semibold text-lg text-foreground mb-2">
            Nenhum material ainda
          </h3>
          <p className="text-muted-foreground mb-6">
            Envie PDFs, transcrições ou fotos de lousa para começar
          </p>
          <Button onClick={() => setShowUpload(true)}>Enviar primeiro material</Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((material) => (
            <Card key={material.id} className="card-hover">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="text-3xl flex-shrink-0">
                  {TYPE_ICONS[material.type] || '📄'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium text-foreground truncate">{material.title}</h3>
                    <Badge variant={STATUS_VARIANT[material.status]}>
                      {STATUS_LABELS[material.status]}
                    </Badge>
                    {material.subjects && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full text-white font-medium"
                        style={{ backgroundColor: (material.subjects as any).color }}
                      >
                        {(material.subjects as any).name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatRelativeDate(material.created_at)}
                  </p>
                </div>
                {material.status === 'concluido' && (
                  <Link href={`/biblioteca/${material.id}`}>
                    <Button variant="outline" size="sm">Ver conteúdo</Button>
                  </Link>
                )}
                {material.status === 'processando' && (
                  <div className="flex-shrink-0">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {(material.status === 'pendente' || material.status === 'erro') && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={reprocessing === material.id}
                    onClick={() => handleReprocess(material)}
                  >
                    {reprocessing === material.id ? (
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Reprocessar'
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onSuccess={handleSuccess}
          subjects={subjects}
        />
      )}
    </div>
  );
}
