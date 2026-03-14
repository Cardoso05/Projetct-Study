import Groq from 'groq-sdk';
import fs from 'fs';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function transcribeAudio(filePath: string): Promise<string> {
  const transcription = await groq.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: 'whisper-large-v3',
    response_format: 'text',
  });

  return transcription as unknown as string;
}

export async function transcribeBuffer(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const blob = new Blob([buffer], { type: mimeType });
  const file = new File([blob], filename || 'audio.mp3', { type: mimeType });

  const transcription = await groq.audio.transcriptions.create({
    file,
    model: 'whisper-large-v3',
    response_format: 'text',
  });

  return transcription as unknown as string;
}
