'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Subject = {
  id: string;
  name: string;
  color: string;
  exam_date: string | null;
  created_at: string;
};

const CORES = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
];

export function DisciplinasClient({ initialSubjects }: { initialSubjects: Subject[] }) {
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [examDate, setExamDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          color,
          examDate: examDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar');
      setSubjects((s) => [...s, data]);
      setName('');
      setExamDate('');
      setColor('#6366f1');
      setShowForm(false);
    } catch (err: any) {
      setError(err?.message || 'Erro ao criar');
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(id: string) {
    if (!editName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          color: editColor || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao editar');
      setSubjects((s) => s.map((sub) => (sub.id === id ? data : sub)));
      setEditingId(null);
    } catch (err: any) {
      setError(err?.message || 'Erro ao editar');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remover esta disciplina? Os materiais não serão excluídos.')) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/subjects/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Erro ao remover');
      }
      setSubjects((s) => s.filter((sub) => sub.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Erro ao remover');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full sm:w-auto">
          + Nova disciplina
        </Button>
      ) : (
        <form onSubmit={handleCreate} className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h3 className="font-display font-semibold text-foreground">Nova disciplina</h3>
          <Input
            label="Nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Cálculo III"
            required
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Cor</label>
            <div className="flex gap-2 flex-wrap">
              {CORES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-transform',
                    color === c ? 'border-foreground scale-110' : 'border-transparent'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <Input
            label="Data da prova (opcional)"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
          {error && (
            <p className="text-sm text-destructive bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading} disabled={!name.trim()}>
              Criar
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {subjects.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">
            Nenhuma disciplina. Crie uma para organizar seus materiais.
          </p>
        ) : (
          subjects.map((sub) => (
            <div
              key={sub.id}
              className="bg-card rounded-xl border border-border p-4 flex items-center justify-between"
            >
              {editingId === sub.id ? (
                <div className="flex-1 flex gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 h-9 rounded-lg border border-input px-3 text-sm"
                    autoFocus
                  />
                  <div className="flex gap-1">
                    {CORES.slice(0, 5).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditColor(c)}
                        className={cn(
                          'w-6 h-6 rounded-full border',
                          editColor === c ? 'border-foreground' : 'border-transparent'
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <Button size="sm" onClick={() => handleUpdate(sub.id)} disabled={loading}>
                    Salvar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: sub.color }}
                    />
                    <div>
                      <span className="font-medium text-foreground">{sub.name}</span>
                      {sub.exam_date && (
                        <p className="text-xs text-muted-foreground">
                          Prova: {format(new Date(sub.exam_date), "dd MMM yyyy", { locale: ptBR })}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingId(sub.id);
                        setEditName(sub.name);
                        setEditColor(sub.color);
                      }}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(sub.id)}
                      className="text-sm text-destructive hover:underline"
                    >
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
