'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ResumoViewer } from '@/components/study/resumo-viewer';
import { FlashcardViewer } from '@/components/study/flashcard-viewer';
import { QuestionarioViewer } from '@/components/study/questionario-viewer';
import { cn } from '@/lib/utils';

type ContentItem = {
  id: string;
  type: 'resumo' | 'flashcard' | 'questionario';
  title: string;
  body: any;
  is_edited: boolean;
};

type Material = {
  id: string;
  title: string;
  type: string;
  created_at: string;
  subjects?: { name: string; color: string } | null;
};

interface Props {
  material: Material;
  contentItems: ContentItem[];
}

const TYPE_TABS = [
  { type: 'resumo', label: 'Resumo', icon: '📝' },
  { type: 'flashcard', label: 'Flashcards', icon: '🃏' },
  { type: 'questionario', label: 'Questionário', icon: '❓' },
] as const;

export function MaterialDetailClient({ material, contentItems }: Props) {
  const [activeTab, setActiveTab] = useState<'resumo' | 'flashcard' | 'questionario'>('resumo');

  const activeItem = contentItems.find((c) => c.type === activeTab);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/biblioteca" className="hover:text-foreground transition-colors">
          Biblioteca
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate">{material.title}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="font-display text-xl font-bold text-foreground">{material.title}</h1>
            {material.subjects && (
              <span
                className="text-xs px-2 py-0.5 rounded-full text-white font-medium"
                style={{ backgroundColor: (material.subjects as any).color }}
              >
                {(material.subjects as any).name}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {contentItems.length} itens gerados pela IA
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-border">
        {TYPE_TABS.map((tab) => {
          const item = contentItems.find((c) => c.type === tab.type);
          return (
            <button
              key={tab.type}
              onClick={() => setActiveTab(tab.type)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === tab.type
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{tab.icon}</span>
              {tab.label}
              {item?.is_edited && (
                <Badge variant="secondary" className="text-xs py-0">editado</Badge>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {!activeItem ? (
        <div className="text-center py-16 text-muted-foreground">
          <p>Conteúdo ainda não disponível</p>
        </div>
      ) : (
        <div className="animate-fade-in">
          {activeItem.type === 'resumo' && (
            <ResumoViewer item={activeItem} />
          )}
          {activeItem.type === 'flashcard' && (
            <FlashcardViewer item={{ ...activeItem, materialId: material.id }} />
          )}
          {activeItem.type === 'questionario' && (
            <QuestionarioViewer item={activeItem} />
          )}
        </div>
      )}
    </div>
  );
}
