'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';

type Schedule = {
  id: string;
  scheduled_date: string;
  interval_days: number;
  content_items: {
    id: string;
    title: string;
    type: string;
    subjects?: { name: string; color: string } | null;
  } | null;
};

interface Props {
  todaySchedules: Schedule[];
  upcomingSchedules: Schedule[];
}

const INTERVAL_LABELS: Record<number, string> = {
  1: 'D+1',
  3: 'D+3',
  7: 'D+7',
  14: 'D+14',
  30: 'D+30',
};

const TYPE_ICONS: Record<string, string> = {
  resumo: '📝',
  flashcard: '🃏',
  questionario: '❓',
};

export function CalendarioClient({ todaySchedules, upcomingSchedules }: Props) {
  const router = useRouter();
  const [completing, setCompleting] = useState<string | null>(null);

  async function markCompleted(scheduleId: string) {
    setCompleting(scheduleId);
    await fetch(`/api/schedule/${scheduleId}/complete`, { method: 'POST' });
    router.refresh();
    setCompleting(null);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-foreground">Calendário de Revisão</h1>
        <p className="text-muted-foreground mt-1">
          Algoritmo baseado na curva de Ebbinghaus — D+1, D+3, D+7, D+14, D+30
        </p>
      </div>

      {/* Revisões de hoje */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="font-display font-semibold text-lg text-foreground">Para hoje</h2>
          {todaySchedules.length > 0 && (
            <Badge variant="destructive">{todaySchedules.length}</Badge>
          )}
        </div>

        {todaySchedules.length === 0 ? (
          <div className="bg-green-50 rounded-xl border border-green-200 p-6 text-center">
            <div className="text-3xl mb-2">✅</div>
            <p className="font-medium text-green-800">Em dia! Nenhuma revisão pendente hoje.</p>
            <p className="text-sm text-green-600 mt-1">Continue assim — a constância é chave.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todaySchedules.map((s) => (
              <Card key={s.id} className="border-primary/30">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="text-2xl flex-shrink-0">
                    {TYPE_ICONS[s.content_items?.type || ''] || '📚'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-foreground truncate">
                        {s.content_items?.title}
                      </span>
                      <Badge variant="warning">
                        {INTERVAL_LABELS[s.interval_days] || `D+${s.interval_days}`}
                      </Badge>
                      {s.content_items?.subjects && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full text-white font-medium"
                          style={{ backgroundColor: s.content_items.subjects.color }}
                        >
                          {s.content_items.subjects.name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Revisão {INTERVAL_LABELS[s.interval_days]}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {s.content_items?.id && (
                      <Link href={`/biblioteca/${(s as any).content_items?.material_id || ''}`}>
                        <Button size="sm">Revisar</Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Próximas revisões */}
      <div>
        <h2 className="font-display font-semibold text-lg text-foreground mb-4">Próximas revisões</h2>

        {upcomingSchedules.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhuma revisão agendada.</p>
        ) : (
          <div className="space-y-2">
            {upcomingSchedules.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border"
              >
                <div className="w-12 text-center flex-shrink-0">
                  <div className="text-xs text-muted-foreground">
                    {new Date(s.scheduled_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                  </div>
                </div>
                <div className="text-xl">{TYPE_ICONS[s.content_items?.type || ''] || '📚'}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {s.content_items?.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {INTERVAL_LABELS[s.interval_days] || `D+${s.interval_days}`}
                  </p>
                </div>
                {s.content_items?.subjects && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full text-white font-medium flex-shrink-0"
                    style={{ backgroundColor: s.content_items.subjects.color }}
                  >
                    {s.content_items.subjects.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sobre a revisão espaçada */}
      <div className="mt-10 bg-accent rounded-xl p-5 border border-primary/20">
        <h3 className="font-display font-semibold text-accent-foreground mb-2">
          📊 Como funciona a revisão espaçada
        </h3>
        <p className="text-sm text-muted-foreground mb-3">
          Baseada na curva de Ebbinghaus: sem revisão, esquecemos ~70% em 24h. 
          Revisando nos momentos certos, retemos por meses.
        </p>
        <div className="flex gap-2 flex-wrap">
          {[1, 3, 7, 14, 30].map((d) => (
            <div key={d} className="bg-card rounded-lg px-3 py-1.5 text-xs font-medium text-foreground border border-border">
              D+{d}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
