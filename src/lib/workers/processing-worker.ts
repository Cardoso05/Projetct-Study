import { Worker, Job } from 'bullmq';
import { redisConnection } from '../bullmq/redis';
import { generateResumo, generateFlashcards, generateQuestions } from '../ai/claude';
import { extractPdfText, extractDocxText, extractSubtitleText } from '../ai/extractors';
import { transcribeBuffer } from '../ai/whisper';
import { createInitialSchedules } from '../spaced-rep/intervals';
import type { ProcessingJobData } from '../bullmq/queues';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function downloadFile(storagePath: string): Promise<Buffer> {
  const { data, error } = await supabase.storage
    .from('materials')
    .download(storagePath);

  if (error || !data) throw new Error(`Erro ao baixar arquivo: ${error?.message}`);

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function extractText(
  type: ProcessingJobData['type'],
  buffer: Buffer,
  filename: string
): Promise<string> {
  switch (type) {
    case 'pdf':
      return extractPdfText(buffer);
    case 'docx':
      return extractDocxText(buffer);
    case 'txt':
      return buffer.toString('utf-8');
    case 'srt':
    case 'vtt':
      return extractSubtitleText(buffer.toString('utf-8'));
    case 'audio':
    case 'video': {
      const mimeType = type === 'audio' ? 'audio/mpeg' : 'video/mp4';
      return transcribeBuffer(buffer, filename, mimeType);
    }
    case 'imagem':
      // OCR é feito no client-side com Tesseract.js; texto já vem no job
      return buffer.toString('utf-8');
    default:
      return buffer.toString('utf-8');
  }
}

export function startWorker() {
  const worker = new Worker<ProcessingJobData>(
    'material-processing',
    async (job: Job<ProcessingJobData>) => {
      const { materialId, userId, type, storagePath, title, subjectId } = job.data;
      console.log('[Worker] Job iniciado:', materialId, title);

      // Atualizar status para "processando"
      await supabase
        .from('materials')
        .update({ status: 'processando' })
        .eq('id', materialId);

      await job.updateProgress(10);

      // Baixar arquivo do Supabase Storage
      const buffer = await downloadFile(storagePath);
      await job.updateProgress(25);

      // Extrair texto
      const extractedText = await extractText(type, buffer, title);
      if (!extractedText || extractedText.trim().length < 50) {
        throw new Error('Texto extraído insuficiente para processamento');
      }

      await supabase
        .from('materials')
        .update({ extracted_text: extractedText })
        .eq('id', materialId);

      await job.updateProgress(40);

      // Buscar perfil para personalização (learning_style, preferred_formats)
      const { data: profile } = await supabase
        .from('profiles')
        .select('learning_style, preferred_formats')
        .eq('id', userId)
        .single();

      const profileOptions = {
        learningStyle: profile?.learning_style ?? null,
        preferredFormats: profile?.preferred_formats ?? [],
      };

      // Gerar conteúdo via IA em paralelo (personalizado pelo perfil)
      const [resumoData, flashcardsData, questionsData] = await Promise.all([
        generateResumo(extractedText, title, profileOptions),
        generateFlashcards(extractedText, title, profileOptions),
        generateQuestions(extractedText, title, profileOptions),
      ]);

      await job.updateProgress(80);

      // Inserir conteúdo gerado no banco
      const contentItems = [
        {
          user_id: userId,
          material_id: materialId,
          subject_id: subjectId || null,
          type: 'resumo' as const,
          title: `Resumo — ${title}`,
          body: resumoData,
        },
        {
          user_id: userId,
          material_id: materialId,
          subject_id: subjectId || null,
          type: 'flashcard' as const,
          title: `Flashcards — ${title}`,
          body: { cards: flashcardsData },
        },
        {
          user_id: userId,
          material_id: materialId,
          subject_id: subjectId || null,
          type: 'questionario' as const,
          title: `Questionário — ${title}`,
          body: { questions: questionsData },
        },
      ];

      const { data: inserted, error: insertError } = await supabase
        .from('content_items')
        .insert(contentItems)
        .select('id');

      if (insertError || !inserted) {
        throw new Error(`Erro ao salvar conteúdo: ${insertError?.message}`);
      }

      // Criar agendamento inicial de revisão espaçada para cada item
      const schedules = inserted.map((item) =>
        createInitialSchedules(item.id, userId)
      );

      await supabase.from('review_schedules').insert(schedules);

      // Marcar material como concluído
      await supabase
        .from('materials')
        .update({ status: 'concluido' })
        .eq('id', materialId);

      await job.updateProgress(100);

      // Enviar push notification ao aluno
      await notifyUser(userId, title);

      return { materialId, contentItemIds: inserted.map((i) => i.id) };
    },
    {
      connection: redisConnection,
      concurrency: 3,
    }
  );

  worker.on('failed', async (job, error) => {
    console.error('[Worker] Job falhou:', job?.id, job?.data?.materialId, error?.message);
    if (job) {
      await supabase
        .from('materials')
        .update({ status: 'erro', error_message: error.message })
        .eq('id', job.data.materialId);
    }
  });

  worker.on('error', (err) => {
    console.error('[Worker] Erro de conexão Redis:', err.message);
  });

  return worker;
}

async function notifyUser(userId: string, materialTitle: string) {
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (!subs || subs.length === 0) return;

  const webpush = await import('web-push');
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const payload = JSON.stringify({
    title: 'Material processado!',
    body: `"${materialTitle}" está pronto: resumo, flashcards e questões gerados.`,
    icon: '/icons/icon-192x192.png',
    url: '/biblioteca',
  });

  await Promise.allSettled(
    subs.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload
      )
    )
  );
}
