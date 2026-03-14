'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';

export default function VerificarEmailPage() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-display font-bold text-xl text-foreground">EstudoIA</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-foreground">Verifique seu e-mail</h1>
          <p className="text-muted-foreground mt-2">
            {email ? (
              <>Enviamos um link de confirmação para <strong className="text-foreground">{email}</strong>.</>
            ) : (
              'Enviamos um link de confirmação para o endereço informado.'
            )}
          </p>
        </div>

        <div className="bg-card rounded-2xl border border-border p-8 shadow-card space-y-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-center space-y-2">
            <p className="text-sm text-foreground">
              Clique no link que enviamos para ativar sua conta.
            </p>
            <p className="text-xs text-muted-foreground">
              Não encontrou o e-mail? Verifique a pasta de spam ou lixo eletrônico.
            </p>
          </div>
          <Link href="/login">
            <Button variant="outline" className="w-full">
              Já confirmei, ir para login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
