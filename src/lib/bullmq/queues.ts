import { Queue } from 'bullmq';
import { redisConnection } from './redis';

export const processingQueue = new Queue('material-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export type ProcessingJobData = {
  materialId: string;
  userId: string;
  type: 'pdf' | 'txt' | 'srt' | 'vtt' | 'docx' | 'imagem' | 'audio' | 'video';
  storagePath: string;
  title: string;
  subjectId?: string;
};

export async function enqueueProcessing(data: ProcessingJobData, options?: { jobId?: string }) {
  const jobId = options?.jobId ?? `material-${data.materialId}`;
  return processingQueue.add('process', data, { jobId });
}
