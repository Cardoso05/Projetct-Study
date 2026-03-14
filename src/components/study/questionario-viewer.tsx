'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface Question {
  type: 'multipla_escolha' | 'verdadeiro_falso' | 'dissertativa';
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
}

interface QuestionarioViewerProps {
  item: {
    id: string;
    title: string;
    body: { questions: Question[] };
  };
}

export function QuestionarioViewer({ item }: QuestionarioViewerProps) {
  const questions = item.body.questions || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [essayAnswer, setEssayAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [startTime] = useState(Date.now());

  const current = questions[currentIndex];

  function checkAnswer(): boolean {
    if (!current) return false;
    if (current.type === 'multipla_escolha' || current.type === 'verdadeiro_falso') {
      return selectedAnswer === current.answer;
    }
    return true; // Dissertativas sempre marcam como correto (auto-avaliação)
  }

  function handleSubmit() {
    if (current.type !== 'dissertativa' && !selectedAnswer) return;
    setSubmitted(true);
    if (checkAnswer()) setScore((s) => s + 1);
  }

  function handleNext() {
    // Registrar sessão
    fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contentItemId: item.id,
        cardIndex: currentIndex,
        correct: checkAnswer(),
        durationSeconds: Math.round((Date.now() - startTime) / 1000),
      }),
    });

    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      setEssayAnswer('');
      setSubmitted(false);
    }
  }

  function restart() {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setEssayAnswer('');
    setSubmitted(false);
    setScore(0);
    setFinished(false);
  }

  if (questions.length === 0) {
    return <div className="text-center py-16 text-muted-foreground">Nenhuma questão disponível</div>;
  }

  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    return (
      <div className="max-w-lg mx-auto text-center py-8 space-y-6 animate-fade-in">
        <div className={cn(
          'w-20 h-20 rounded-full flex items-center justify-center mx-auto',
          percent >= 70 ? 'bg-green-100' : percent >= 50 ? 'bg-amber-100' : 'bg-red-100'
        )}>
          <span className="font-display text-3xl font-bold">
            {percent >= 70 ? '🎉' : percent >= 50 ? '📚' : '💪'}
          </span>
        </div>
        <div>
          <h3 className="font-display font-bold text-2xl text-foreground">{percent}%</h3>
          <p className="text-muted-foreground mt-1">
            {score} de {questions.length} questões corretas
          </p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-sm text-left">
          <p className="font-medium text-foreground mb-1">
            {percent >= 70 ? 'Excelente desempenho!' : percent >= 50 ? 'Bom progresso!' : 'Continue praticando!'}
          </p>
          <p className="text-muted-foreground">
            {percent >= 70
              ? 'Você domina bem este conteúdo.'
              : 'Revise os flashcards e tente novamente em breve.'}
          </p>
        </div>
        <Button onClick={restart} variant="outline">Tentar novamente</Button>
      </div>
    );
  }

  const isCorrect = submitted && checkAnswer();
  const isWrong = submitted && !checkAnswer();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Questão {currentIndex + 1} de {questions.length}</span>
        <span className="font-medium text-foreground">{score} acertos</span>
      </div>
      <Progress value={currentIndex} max={questions.length} />

      <div className="bg-card rounded-2xl border border-border p-6 shadow-card">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-7 h-7 rounded-full gradient-primary flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
            {currentIndex + 1}
          </div>
          <p className="font-medium text-foreground leading-relaxed">{current?.question}</p>
        </div>

        {/* Múltipla escolha */}
        {current?.type === 'multipla_escolha' && current.options && (
          <div className="space-y-2">
            {current.options.map((opt, i) => (
              <button
                key={i}
                disabled={submitted}
                onClick={() => setSelectedAnswer(opt)}
                className={cn(
                  'w-full text-left p-3 rounded-lg border-2 text-sm transition-all',
                  !submitted && selectedAnswer === opt && 'border-primary bg-accent',
                  !submitted && selectedAnswer !== opt && 'border-border hover:border-primary/40',
                  submitted && opt === current.answer && 'border-green-500 bg-green-50 text-green-800',
                  submitted && selectedAnswer === opt && opt !== current.answer && 'border-red-400 bg-red-50 text-red-800'
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {/* Verdadeiro/Falso */}
        {current?.type === 'verdadeiro_falso' && (
          <div className="grid grid-cols-2 gap-3">
            {['Verdadeiro', 'Falso'].map((opt) => (
              <button
                key={opt}
                disabled={submitted}
                onClick={() => setSelectedAnswer(opt)}
                className={cn(
                  'p-4 rounded-xl border-2 text-sm font-medium transition-all',
                  !submitted && selectedAnswer === opt && 'border-primary bg-accent',
                  !submitted && selectedAnswer !== opt && 'border-border hover:border-primary/40',
                  submitted && opt === current.answer && 'border-green-500 bg-green-50 text-green-800',
                  submitted && selectedAnswer === opt && opt !== current.answer && 'border-red-400 bg-red-50 text-red-800'
                )}
              >
                {opt === 'Verdadeiro' ? '✅ Verdadeiro' : '❌ Falso'}
              </button>
            ))}
          </div>
        )}

        {/* Dissertativa */}
        {current?.type === 'dissertativa' && (
          <textarea
            value={essayAnswer}
            onChange={(e) => setEssayAnswer(e.target.value)}
            disabled={submitted}
            placeholder="Escreva sua resposta aqui..."
            rows={4}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        )}

        {/* Explicação após submissão */}
        {submitted && (
          <div className={cn(
            'mt-4 p-4 rounded-xl text-sm animate-fade-in',
            isCorrect ? 'bg-green-50 border border-green-200' : isWrong ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
          )}>
            {isCorrect && <p className="font-medium text-green-800 mb-1">✅ Correto!</p>}
            {isWrong && (
              <p className="font-medium text-red-800 mb-1">
                ❌ Incorreto — Resposta: {current.answer}
              </p>
            )}
            {current?.type === 'dissertativa' && (
              <p className="font-medium text-blue-800 mb-1">💡 Resposta esperada:</p>
            )}
            <p className={isCorrect ? 'text-green-700' : isWrong ? 'text-red-700' : 'text-blue-700'}>
              {current?.explanation}
            </p>
            {current?.type === 'dissertativa' && (
              <p className="text-blue-700 mt-1">{current.answer}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {!submitted ? (
          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={current?.type !== 'dissertativa' && !selectedAnswer}
          >
            Confirmar resposta
          </Button>
        ) : (
          <Button className="w-full" onClick={handleNext}>
            {currentIndex + 1 >= questions.length ? 'Ver resultado' : 'Próxima questão'}
          </Button>
        )}
      </div>
    </div>
  );
}
