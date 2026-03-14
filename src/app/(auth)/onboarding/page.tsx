'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

type LearningStyle = 'visual' | 'auditivo' | 'leitura' | 'pratico';
type ContentFormat = 'resumo' | 'flashcard' | 'questionario';

const LEARNING_STYLES = [
  { id: 'visual' as LearningStyle, icon: '👁️', label: 'Visual', desc: 'Aprendo melhor com diagramas, mapas e imagens' },
  { id: 'auditivo' as LearningStyle, icon: '🎧', label: 'Auditivo', desc: 'Prefiro ouvir explicações e podcasts' },
  { id: 'leitura' as LearningStyle, icon: '📖', label: 'Leitura/Escrita', desc: 'Gosto de ler textos e fazer anotações' },
  { id: 'pratico' as LearningStyle, icon: '✍️', label: 'Prático', desc: 'Aprendo fazendo exercícios e aplicações' },
];

const CONTENT_FORMATS = [
  { id: 'resumo' as ContentFormat, icon: '📝', label: 'Resumos', desc: 'Texto organizado com tópicos-chave' },
  { id: 'flashcard' as ContentFormat, icon: '🃏', label: 'Flashcards', desc: 'Cartões de memorização frente/verso' },
  { id: 'questionario' as ContentFormat, icon: '❓', label: 'Questionários', desc: 'Questões para testar conhecimento' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [university, setUniversity] = useState('');
  const [course, setCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [shift, setShift] = useState('');
  const [learningStyle, setLearningStyle] = useState<LearningStyle | null>(null);
  const [preferredFormats, setPreferredFormats] = useState<ContentFormat[]>([]);

  function toggleFormat(f: ContentFormat) {
    setPreferredFormats((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  }

  async function handleFinish() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/login'); return; }

    await supabase.from('profiles').update({
      university,
      course,
      semester: parseInt(semester) || null,
      shift,
      learning_style: learningStyle,
      preferred_formats: preferredFormats,
      onboarding_completed: true,
    }).eq('id', user.id);

    router.push('/biblioteca');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-display font-bold text-lg text-foreground">EstudoIA</span>
          </div>
          <Progress value={step} max={3} showPercent className="mb-2" />
          <p className="text-sm text-muted-foreground">Passo {step} de 3</p>
        </div>

        <div className="bg-card rounded-2xl border border-border p-8 shadow-card animate-fade-in">
          {step === 1 && (
            <div>
              <h2 className="font-display text-xl font-bold text-foreground mb-1">
                Sobre sua faculdade
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Vamos personalizar sua experiência
              </p>
              <div className="flex flex-col gap-4">
                <Input
                  label="Universidade"
                  placeholder="Ex: USP, UNICAMP, UFRJ..."
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                />
                <Input
                  label="Curso"
                  placeholder="Ex: Engenharia de Software, Direito..."
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">Semestre</label>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Selecione</option>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>{i + 1}º semestre</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">Turno</label>
                    <select
                      value={shift}
                      onChange={(e) => setShift(e.target.value)}
                      className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Selecione</option>
                      <option value="manha">Manhã</option>
                      <option value="tarde">Tarde</option>
                      <option value="noite">Noite</option>
                      <option value="integral">Integral</option>
                    </select>
                  </div>
                </div>
              </div>
              <Button
                className="w-full mt-6"
                onClick={() => setStep(2)}
                disabled={!university || !course}
              >
                Próximo
              </Button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="font-display text-xl font-bold text-foreground mb-1">
                Como você aprende melhor?
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Escolha seu estilo predominante
              </p>
              <div className="grid grid-cols-2 gap-3">
                {LEARNING_STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setLearningStyle(style.id)}
                    className={cn(
                      'p-4 rounded-xl border-2 text-left transition-all duration-150',
                      learningStyle === style.id
                        ? 'border-primary bg-accent'
                        : 'border-border bg-background hover:border-primary/40'
                    )}
                  >
                    <div className="text-2xl mb-2">{style.icon}</div>
                    <div className="font-medium text-sm text-foreground">{style.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{style.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  Voltar
                </Button>
                <Button className="flex-1" onClick={() => setStep(3)} disabled={!learningStyle}>
                  Próximo
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-display text-xl font-bold text-foreground mb-1">
                Quais formatos você prefere?
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Selecione um ou mais (você pode mudar depois)
              </p>
              <div className="flex flex-col gap-3">
                {CONTENT_FORMATS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => toggleFormat(f.id)}
                    className={cn(
                      'flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-150',
                      preferredFormats.includes(f.id)
                        ? 'border-primary bg-accent'
                        : 'border-border bg-background hover:border-primary/40'
                    )}
                  >
                    <span className="text-2xl">{f.icon}</span>
                    <div>
                      <div className="font-medium text-sm text-foreground">{f.label}</div>
                      <div className="text-xs text-muted-foreground">{f.desc}</div>
                    </div>
                    {preferredFormats.includes(f.id) && (
                      <div className="ml-auto w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                  Voltar
                </Button>
                <Button
                  className="flex-1"
                  loading={loading}
                  onClick={handleFinish}
                  disabled={preferredFormats.length === 0}
                >
                  Começar a estudar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
