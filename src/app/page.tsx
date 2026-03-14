import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-card/80 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-display font-bold text-lg text-foreground">EstudoIA</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">Entrar</Button>
            </Link>
            <Link href="/cadastro">
              <Button size="sm">Começar grátis</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse-soft" />
            Powered by Claude AI
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold text-foreground leading-tight mb-6">
            Transforme suas aulas em{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              material de estudo
            </span>{' '}
            em segundos
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Envie PDFs, transcrições, fotos de lousa ou áudios. A IA gera resumos,
            flashcards e questões automaticamente. Estude com revisão espaçada baseada
            na ciência.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/cadastro">
              <Button size="lg">Começar gratuitamente</Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline">Já tenho conta</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-card border-y border-border">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-3xl font-bold text-center text-foreground mb-12">
            Tudo que você precisa para estudar melhor
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="p-6 rounded-xl border border-border bg-background card-hover">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4 text-2xl">
                  {f.icon}
                </div>
                <h3 className="font-display font-semibold text-lg text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-3xl font-bold text-center text-foreground mb-12">
            Como funciona
          </h2>
          <div className="flex flex-col gap-8">
            {steps.map((s, i) => (
              <div key={s.title} className="flex gap-6 items-start">
                <div className="flex-shrink-0 w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-bold font-display">
                  {i + 1}
                </div>
                <div>
                  <h3 className="font-display font-semibold text-lg text-foreground mb-1">{s.title}</h3>
                  <p className="text-muted-foreground">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="p-10 rounded-2xl gradient-primary text-white">
            <h2 className="font-display text-3xl font-bold mb-4">
              Comece a estudar de forma inteligente
            </h2>
            <p className="text-white/80 mb-8">
              Junte-se a milhares de estudantes que transformaram sua rotina de estudos
            </p>
            <Link href="/cadastro">
              <Button variant="secondary" size="lg" className="bg-white text-primary hover:bg-white/90">
                Criar conta gratuitamente
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-8 border-t border-border text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} EstudoIA. Todos os direitos reservados.
      </footer>
    </main>
  );
}

const features = [
  {
    icon: '📄',
    title: 'Múltiplos formatos',
    desc: 'PDF, DOCX, TXT, SRT, fotos de lousa com OCR e áudios/vídeos com transcrição automática.',
  },
  {
    icon: '🤖',
    title: 'IA especializada',
    desc: 'Resumos estruturados, flashcards e questões gerados automaticamente por Claude.',
  },
  {
    icon: '🔁',
    title: 'Revisão espaçada',
    desc: 'Algoritmo científico baseado na curva de Ebbinghaus: D+1, D+3, D+7, D+14, D+30.',
  },
  {
    icon: '📱',
    title: 'Funciona offline',
    desc: 'PWA instalável na home screen. Estude no metrô sem internet com Service Worker.',
  },
  {
    icon: '📊',
    title: 'Progresso detalhado',
    desc: 'Acompanhe seus acertos, streaks e evolução por disciplina.',
  },
  {
    icon: '👥',
    title: 'Comunidade',
    desc: 'Compartilhe materiais com colegas do mesmo curso e universidade.',
  },
];

const steps = [
  {
    title: 'Envie seu material',
    desc: 'Upload de PDF, foto da lousa, áudio da aula ou qualquer texto. Processamos em menos de 60 segundos.',
  },
  {
    title: 'IA gera seu conteúdo de estudo',
    desc: 'Resumo estruturado, 15-25 flashcards e 10 questões são criados automaticamente.',
  },
  {
    title: 'Estude com foco',
    desc: 'Escolha seu formato preferido e estude. O sistema registra sua confiança em cada item.',
  },
  {
    title: 'Revisão no momento certo',
    desc: 'Receba notificações para revisar nos intervalos ideais. Nunca esqueça mais.',
  },
];
