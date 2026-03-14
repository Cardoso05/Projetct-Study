'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { saveOfflineSession } from '@/lib/offline/indexed-db';
import { cacheContentForOffline } from '@/components/pwa/pwa-provider';

interface Flashcard {
  front: string;
  back: string;
}

interface FlashcardViewerProps {
  item: {
    id: string;
    title: string;
    body: { cards: Flashcard[] };
    materialId?: string;
  };
}

type Confidence = 'facil' | 'medio' | 'dificil';

export function FlashcardViewer({ item }: FlashcardViewerProps) {
  const cards = item.body.cards || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [results, setResults] = useState<Array<{ confidence: Confidence }>>([]);
  const [finished, setFinished] = useState(false);

  const current = cards[currentIndex];
  const progress = cards.length > 0 ? (currentIndex / cards.length) * 100 : 0;

  useEffect(() => {
    if (typeof window !== 'undefined' && item.id && item.materialId && cards.length > 0) {
      cacheContentForOffline('flashcard', {
        id: item.id,
        contentItemId: item.id,
        materialId: item.materialId,
        title: item.title,
        cards,
      });
    }
  }, [item.id, item.materialId, item.title, cards]);

  function handleConfidence(confidence: Confidence) {
    const newResults = [...results, { confidence }];
    setResults(newResults);

    const payload = {
      contentItemId: item.id,
      cardIndex: currentIndex,
      confidence,
      correct: confidence !== 'dificil',
      durationSeconds: 0,
    };

    fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    }).catch(() => {
      if (typeof window !== 'undefined') {
        saveOfflineSession(payload);
      }
    });

    if (currentIndex + 1 >= cards.length) {
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setIsFlipped(false);
    }
  }

  function restart() {
    setCurrentIndex(0);
    setIsFlipped(false);
    setResults([]);
    setFinished(false);
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        Nenhum flashcard disponível
      </div>
    );
  }

  if (finished) {
    const facil = results.filter((r) => r.confidence === 'facil').length;
    const medio = results.filter((r) => r.confidence === 'medio').length;
    const dificil = results.filter((r) => r.confidence === 'dificil').length;

    return (
      <div className="max-w-lg mx-auto text-center py-8 space-y-6 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <h3 className="font-display font-bold text-xl text-foreground">Sessão concluída!</h3>
          <p className="text-muted-foreground mt-1">{cards.length} flashcards revisados</p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-green-50 rounded-xl p-4 border border-green-200">
            <div className="font-display text-2xl font-bold text-green-700">{facil}</div>
            <div className="text-xs text-green-600 mt-0.5">Fácil</div>
          </div>
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
            <div className="font-display text-2xl font-bold text-amber-700">{medio}</div>
            <div className="text-xs text-amber-600 mt-0.5">Médio</div>
          </div>
          <div className="bg-red-50 rounded-xl p-4 border border-red-200">
            <div className="font-display text-2xl font-bold text-red-700">{dificil}</div>
            <div className="text-xs text-red-600 mt-0.5">Difícil</div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Próxima revisão agendada automaticamente com base no seu desempenho.
        </p>
        <Button onClick={restart} variant="outline">Estudar novamente</Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Card {currentIndex + 1} de {cards.length}</span>
        <span>{Math.round(progress)}%</span>
      </div>
      <Progress value={currentIndex} max={cards.length} />

      {/* Card flip */}
      <div
        className="relative cursor-pointer select-none"
        style={{ perspective: '1000px' }}
        onClick={() => setIsFlipped((f) => !f)}
      >
        <div
          className="relative w-full transition-transform duration-500"
          style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : '' }}
        >
          {/* Frente */}
          <div
            className="bg-card rounded-2xl border-2 border-border p-8 min-h-48 flex flex-col items-center justify-center text-center shadow-card-md"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-4">Frente</div>
            <p className="font-display text-lg font-semibold text-foreground leading-snug">
              {current?.front}
            </p>
            <p className="text-xs text-muted-foreground mt-4">Toque para ver a resposta</p>
          </div>

          {/* Verso */}
          <div
            className="bg-accent rounded-2xl border-2 border-primary/30 p-8 min-h-48 flex flex-col items-center justify-center text-center shadow-card-md absolute inset-0"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="text-xs text-primary uppercase tracking-wider mb-4">Verso</div>
            <p className="text-foreground leading-relaxed">{current?.back}</p>
          </div>
        </div>
      </div>

      {/* Confidence buttons — aparece após virar o card */}
      {isFlipped && (
        <div className="animate-fade-in">
          <p className="text-sm text-center text-muted-foreground mb-3">Como foi?</p>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => handleConfidence('dificil')}
              className="py-3 rounded-xl bg-red-50 border-2 border-red-200 text-red-700 text-sm font-medium hover:bg-red-100 transition-colors"
            >
              😰 Difícil
            </button>
            <button
              onClick={() => handleConfidence('medio')}
              className="py-3 rounded-xl bg-amber-50 border-2 border-amber-200 text-amber-700 text-sm font-medium hover:bg-amber-100 transition-colors"
            >
              🤔 Médio
            </button>
            <button
              onClick={() => handleConfidence('facil')}
              className="py-3 rounded-xl bg-green-50 border-2 border-green-200 text-green-700 text-sm font-medium hover:bg-green-100 transition-colors"
            >
              😊 Fácil
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
