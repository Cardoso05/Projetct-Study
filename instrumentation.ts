export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startWorker } = await import('./src/lib/workers/processing-worker');
    startWorker();
    console.log('[Worker] material-processing iniciado, escutando jobs no Redis');
  }
}
