'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Badge } from '@/components/ui/badge';

interface ResumoViewerProps {
  item: {
    id: string;
    title: string;
    body: {
      title?: string;
      summary?: string;
      topics?: string[];
      highlights?: string[];
    };
  };
}

export function ResumoViewer({ item }: ResumoViewerProps) {
  const { summary, topics, highlights } = item.body;

  return (
    <div className="space-y-6">
      {/* Topics */}
      {topics && topics.length > 0 && (
        <div className="bg-accent rounded-xl p-4">
          <h3 className="font-display font-semibold text-sm text-accent-foreground mb-3">
            Tópicos abordados
          </h3>
          <div className="flex flex-wrap gap-2">
            {topics.map((topic, i) => (
              <Badge key={i} variant="default">{topic}</Badge>
            ))}
          </div>
        </div>
      )}

      {/* Highlights */}
      {highlights && highlights.length > 0 && (
        <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
          <h3 className="font-display font-semibold text-sm text-amber-800 mb-3">
            ⭐ Pontos-chave
          </h3>
          <ul className="space-y-1.5">
            {highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-amber-900">
                <span className="mt-0.5 text-amber-500 flex-shrink-0">→</span>
                {h}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary */}
      {summary && (
        <div
          className="
            prose prose-base max-w-none
            prose-headings:font-display prose-headings:font-semibold prose-headings:text-foreground
            prose-headings:mt-8 prose-headings:mb-4 prose-h1:mt-0 prose-h2:border-b prose-h2:border-border prose-h2:pb-2
            prose-p:text-foreground prose-p:leading-[1.75] prose-p:mb-4
            prose-li:text-foreground prose-li:leading-relaxed prose-li:my-1
            prose-ul:my-4 prose-ol:my-4 prose-ul:space-y-1 prose-ol:space-y-1
            prose-strong:text-foreground prose-strong:font-semibold
            prose-blockquote:border-l-primary prose-blockquote:bg-accent/50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg prose-blockquote:italic prose-blockquote:text-foreground/90
            prose-code:text-primary prose-code:bg-accent prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
            prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-pre:rounded-xl prose-pre:overflow-x-auto
            prose-hr:border-border prose-hr:my-8
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline
          "
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}
