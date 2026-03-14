'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function isImageFile(file: File): boolean {
  return IMAGE_TYPES.includes(file.type);
}

interface UploadModalProps {
  onClose: () => void;
  onSuccess: () => void;
  subjects: Array<{ id: string; name: string; color: string }>;
}

type UploadStep = 'select' | 'configure' | 'uploading' | 'success';
type UploadMode = 'file' | 'camera' | 'paste';

export function UploadModal({ onClose, onSuccess, subjects }: UploadModalProps) {
  const [step, setStep] = useState<UploadStep>('select');
  const [mode, setMode] = useState<UploadMode>('file');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraPhoto, setCameraPhoto] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [pasteTitle, setPasteTitle] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);

  const ACCEPTED_TYPES = '.pdf,.txt,.srt,.vtt,.docx,.jpg,.jpeg,.png,.webp,.mp3,.wav,.ogg,.mp4,.webm';

  // OCR client-side para imagens (fotos de lousa)
  useEffect(() => {
    if (step !== 'configure' || !file || !isImageFile(file)) {
      setOcrText('');
      setOcrLoading(false);
      return;
    }
    let cancelled = false;
    setOcrLoading(true);
    import('tesseract.js').then((Tesseract) => {
      Tesseract.default.recognize(file, 'por')
        .then(({ data }) => {
          if (!cancelled) setOcrText(data.text || '');
        })
        .catch((err) => {
          if (!cancelled) setError('Erro ao extrair texto da imagem: ' + (err?.message || 'Tente novamente.'));
        })
        .finally(() => {
          if (!cancelled) setOcrLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [step, file]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setTitle(f.name.replace(/\.[^.]+$/, ''));
    setStep('configure');
  }

  function handlePasteSubmit() {
    const text = pastedText.trim();
    if (text.length < 50) {
      setError('O texto precisa ter pelo menos 50 caracteres para ser processado.');
      return;
    }
    setError('');
    const blob = new Blob([text], { type: 'text/plain' });
    const f = new File([blob], 'transcricao.txt', { type: 'text/plain' });
    setFile(f);
    setTitle(pasteTitle.trim() || 'Transcrição colada');
    setStep('configure');
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    setFile(f);
    setTitle(f.name.replace(/\.[^.]+$/, ''));
    setStep('configure');
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 1920, height: 1080 },
      });
      setCameraStream(stream);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setError('Não foi possível acessar a câmera.');
    }
  }

  function stopCamera() {
    cameraStream?.getTracks().forEach((t) => t.stop());
    setCameraStream(null);
  }

  function takePhoto() {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')!.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCameraPhoto(dataUrl);
    stopCamera();
    // Converter data URL para File
    canvas.toBlob((blob) => {
      if (!blob) return;
      const f = new File([blob], `lousa-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setFile(f);
      setTitle(`Foto de lousa — ${new Date().toLocaleDateString('pt-BR')}`);
      setStep('configure');
    }, 'image/jpeg', 0.92);
  }

  async function handleUpload() {
    if (!file || !title) return;
    if (isImageFile(file) && ocrText.trim().length < 50) return;
    setStep('uploading');
    setProgress(10);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (subjectId) formData.append('subjectId', subjectId);
    if (isImageFile(file) && ocrText.trim()) formData.append('ocrText', ocrText.trim());

    try {
      setProgress(30);
      const res = await fetch('/api/materials/upload', { method: 'POST', body: formData, credentials: 'include' });
      setProgress(70);

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Erro no upload');
      }

      const { material } = await res.json();
      setProgress(100);

      // Polling do status de processamento
      await pollStatus(material.id);
    } catch (err: any) {
      setError(err.message || 'Erro inesperado');
      setStep('configure');
    }
  }

  async function pollStatus(materialId: string) {
    let attempts = 0;
    const max = 120;

    while (attempts < max) {
      await new Promise((r) => setTimeout(r, 3000));
      const res = await fetch(`/api/materials/status?id=${materialId}`);
      const { material } = await res.json();

      if (material?.status === 'concluido') {
        setStep('success');
        return;
      }
      if (material?.status === 'erro') {
        setError(material.error_message || 'Erro no processamento');
        setStep('configure');
        return;
      }
      attempts++;
    }

    setError('Processamento demorou mais que o esperado. Verifique a biblioteca em instantes.');
    setStep('success');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl border border-border w-full max-w-md shadow-xl animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="font-display font-bold text-lg text-foreground">
            {step === 'select' && 'Enviar Material'}
            {step === 'configure' && 'Configurar Material'}
            {step === 'uploading' && 'Processando...'}
            {step === 'success' && 'Material enviado!'}
          </h2>
          <button
            onClick={() => { stopCamera(); onClose(); }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {step === 'select' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setMode('file')}
                  className={cn(
                    'p-3 rounded-xl border-2 text-center transition-all',
                    mode === 'file' ? 'border-primary bg-accent' : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="text-xl mb-1">📁</div>
                  <div className="text-xs font-medium text-foreground">Arquivo</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('camera'); startCamera(); }}
                  className={cn(
                    'p-3 rounded-xl border-2 text-center transition-all',
                    mode === 'camera' ? 'border-primary bg-accent' : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="text-xl mb-1">📷</div>
                  <div className="text-xs font-medium text-foreground">Câmera</div>
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('paste'); setError(''); }}
                  className={cn(
                    'p-3 rounded-xl border-2 text-center transition-all',
                    mode === 'paste' ? 'border-primary bg-accent' : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="text-xl mb-1">📋</div>
                  <div className="text-xs font-medium text-foreground">Colar</div>
                </button>
              </div>

              {mode === 'file' && (
                <>
                  <div
                    onDrop={handleDrop}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-accent/50 transition-all"
                  >
                    <div className="text-4xl mb-3">📄</div>
                    <p className="font-medium text-foreground">Arraste ou clique para selecionar</p>
                    <p className="text-sm text-muted-foreground mt-1">PDF, DOCX, TXT, SRT, VTT, JPG, PNG, MP3, MP4</p>
                    <p className="text-xs text-muted-foreground mt-1">Máximo 100MB</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </>
              )}

              {mode === 'camera' && (
                <div className="relative">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full rounded-xl aspect-video bg-black object-cover"
                  />
                  {cameraStream && (
                    <button
                      onClick={takePhoto}
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full gradient-primary flex items-center justify-center shadow-lg"
                    >
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              {mode === 'paste' && (
                <div className="space-y-3">
                  <Input
                    label="Título"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    placeholder="Ex: Aula 3 — Cálculo III"
                  />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-foreground">
                      Cole a transcrição da aula
                    </label>
                    <textarea
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      placeholder="Cole aqui o texto da transcrição, SRT, ou anotações..."
                      rows={8}
                      className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y min-h-[180px]"
                    />
                    <p className="text-xs text-muted-foreground">Mínimo 50 caracteres</p>
                  </div>
                  {error && (
                    <p className="text-sm text-destructive bg-red-50 px-3 py-2 rounded-lg">{error}</p>
                  )}
                  <Button
                    onClick={handlePasteSubmit}
                    disabled={pastedText.trim().length < 50}
                    className="w-full"
                  >
                    Continuar
                  </Button>
                </div>
              )}
            </div>
          )}

          {step === 'configure' && (
            <div className="space-y-4">
              <Input
                label="Título do material"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Aula 3 — Cálculo III"
                required
              />
              {file && isImageFile(file) && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Texto extraído da imagem (OCR)
                  </label>
                  {ocrLoading ? (
                    <div className="rounded-lg border border-input bg-card p-4 text-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground">Extraindo texto... Aguarde.</p>
                    </div>
                  ) : (
                    <textarea
                      value={ocrText}
                      onChange={(e) => setOcrText(e.target.value)}
                      placeholder="O texto da imagem será extraído automaticamente"
                      rows={6}
                      className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y min-h-[120px]"
                    />
                  )}
                  <p className="text-xs text-muted-foreground">
                    Revise e edite o texto se necessário. Mínimo 50 caracteres.
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">Disciplina (opcional)</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Sem disciplina</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              {error && (
                <p className="text-sm text-destructive bg-red-50 px-3 py-2 rounded-lg">{error}</p>
              )}
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => { setStep('select'); setError(''); setOcrText(''); }}>
                  Voltar
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleUpload}
                  disabled={
                    !title ||
                    (file && isImageFile(file) && (ocrLoading || ocrText.trim().length < 50))
                  }
                >
                  Processar com IA
                </Button>
              </div>
            </div>
          )}

          {step === 'uploading' && (
            <div className="py-4 space-y-6">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <p className="font-display font-semibold text-foreground">IA processando seu material</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Gerando resumo, flashcards e questões...
                </p>
              </div>
              <Progress value={progress} showPercent />
              <div className="text-xs text-center text-muted-foreground">
                Você pode fechar esta janela. Iremos notificá-lo quando estiver pronto.
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="font-display font-semibold text-foreground">Pronto!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Resumo, flashcards e questões foram gerados com sucesso.
                </p>
              </div>
              <Button className="w-full" onClick={() => { onSuccess(); onClose(); }}>
                Ver na biblioteca
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
