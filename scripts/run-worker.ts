/**
 * Rode o worker em um processo separado.
 * Necessário porque instrumentation.ts não executa no next dev.
 *
 * Uso: npm run worker
 * (em outro terminal: npm run dev)
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

// Carrega .env.local ANTES de qualquer import do worker (que usa GROQ_API_KEY, ANTHROPIC_API_KEY, etc.)
try {
  const envPath = resolve(process.cwd(), '.env.local');
  const env = readFileSync(envPath, 'utf-8');
  for (const line of env.split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
  }
} catch {
  console.warn('[Worker] .env.local não encontrado');
}

async function main() {
  const { startWorker } = await import('../src/lib/workers/processing-worker');
  console.log('[Worker] Redis:', process.env.REDIS_URL || 'redis://localhost:6379');
  startWorker();
  console.log('[Worker] material-processing iniciado, escutando jobs');
}
main();
