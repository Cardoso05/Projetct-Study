# EstudoIA

PWA de estudo que transforma materiais de aula (PDFs, transcrições, fotos, áudios) em resumos, flashcards e questões via IA, com revisão espaçada baseada na curva de Ebbinghaus.

## Stack

- **Frontend**: Next.js 14 (App Router), React 18, Tailwind CSS, PWA (next-pwa)
- **Backend**: Next.js API Routes, Supabase (Auth, PostgreSQL, Storage)
- **Filas**: BullMQ + Redis
- **IA**: Anthropic Claude (resumos, flashcards, questões), Groq/Whisper (transcrição de áudio)

## Funcionalidades

### Autenticação
- Cadastro e login via Supabase Auth
- Verificação de e-mail
- Onboarding pós-cadastro

### Materiais
- **Upload** de arquivos (PDF, DOCX, TXT, SRT, VTT, imagens, áudio, vídeo)
- **Transcrição colada** (modo texto no modal de upload)
- Processamento assíncrono via worker (extração de texto + geração de conteúdo)
- Botão "Reprocessar" para materiais pendentes ou com erro

### Conteúdo gerado
- **Resumos** com tópicos, destaques e markdown formatado
- **Flashcards** com revisão espaçada (fácil/médio/difícil)
- **Questionários** (múltipla escolha, verdadeiro/falso, dissertativa)

### Organização
- **Disciplinas** com nome, cor e data de prova
- **Biblioteca** de materiais com filtros por disciplina e status

### Revisão
- **Calendário** com "Para hoje" e "Próximas revisões"
- Algoritmo Ebbinghaus: intervalos D+1, D+3, D+7, D+14, D+30

### Outros
- Perfil do usuário
- Notificações push (envio de lembretes)
- Suporte offline (PWA, IndexedDB)
- Comunidade (página placeholder)

## Estrutura do projeto

```
src/
├── app/
│   ├── (auth)/          # login, cadastro, onboarding, verificar-email
│   ├── (dashboard)/     # biblioteca, calendário, disciplinas, flashcards, questionários, perfil, comunidade
│   ├── api/             # rotas de API
│   └── page.tsx         # landing
├── components/
│   ├── layout/          # sidebar, mobile-nav
│   ├── study/           # resumo-viewer, flashcard-viewer, questionario-viewer
│   ├── upload/          # upload-modal
│   └── ui/              # button, card, badge, input, progress
└── lib/
    ├── ai/              # claude, whisper, extractors
    ├── bullmq/          # redis, queues
    ├── supabase/        # server, client, types
    ├── spaced-rep/      # intervals (Ebbinghaus)
    ├── workers/         # processing-worker
    └── offline/         # indexed-db

supabase/
├── schema.sql           # schema completo (tabelas, RLS, storage bucket)
└── storage-bucket.sql   # apenas bucket materials (alternativo)

scripts/
├── run-worker.ts        # worker de processamento (processo separado)
└── generate-icons.mjs   # ícones PWA
```

## Requisitos

- Node.js 18+
- Redis (local ou Railway/Upstash)
- Conta Supabase
- Chaves: Anthropic, Groq, Resend, VAPID (push)

## Configuração

1. **Clone e instale**
   ```bash
   npm install
   ```

2. **Variáveis de ambiente**
   - Copie `.env.example` para `.env.local`
   - Preencha todas as variáveis

3. **Banco de dados**
   - Crie o projeto no Supabase
   - No SQL Editor, execute `supabase/schema.sql`

4. **Redis**
   - Local: `redis-server` ou Docker `redis:alpine`
   - Configure `REDIS_URL` (ex: `redis://localhost:6380`)

5. **Worker** (necessário para processar materiais)
   ```bash
   npm run worker
   ```
   Em dev, rode em um terminal separado junto com `npm run dev`.

## Scripts

| Comando      | Descrição                      |
|-------------|--------------------------------|
| `npm run dev`   | Next.js em modo desenvolvimento |
| `npm run worker`| Worker de processamento (BullMQ) |
| `npm run build` | Build para produção             |
| `npm run start` | Servidor de produção            |
| `npm run lint`  | ESLint                          |

## APIs principais

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/materials/upload` | POST | Upload e enfileiramento de material |
| `/api/materials/reprocess` | POST | Reenfileirar material pendente/erro |
| `/api/materials/status` | GET | Status de processamento |
| `/api/subjects` | GET, POST | CRUD de disciplinas |
| `/api/content` | GET, PATCH | Listar/editar conteúdo |
| `/api/sessions` | POST | Registrar sessão (flashcards) e atualizar revisão espaçada |
| `/api/schedule` | GET | Schedules por intervalo de datas |
| `/api/schedule/today` | GET | Revisões pendentes para hoje |

## Deploy

- **Vercel**: deploy do Next.js
- **Railway / Upstash**: Redis
- **Supabase**: hospedado
- O worker precisa rodar separadamente (VPS, Railway, ou outro serviço) e apontar para o mesmo Redis.
# Projetct-Study
