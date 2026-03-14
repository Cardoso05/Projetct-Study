# Validação do fluxo áudio/vídeo (Quick Win 3)

Checklist para validar que transcrição e processamento de áudio/vídeo funciona end-to-end.

## Pré-requisitos

- `GROQ_API_KEY` configurada no `.env.local`
- Redis rodando
- Worker rodando (`npm run worker` em terminal separado)
- App rodando (`npm run dev`)

## Passos

1. **Upload de áudio**
   - Acesse Biblioteca → Novo material
   - Selecione um arquivo MP3 de ~5 minutos (ex: aula, podcast)
   - Preencha título e disciplina
   - Clique em "Processar com IA"

2. **Verificar no terminal do worker**
   - Deve aparecer `[Worker] Job iniciado: <id> <título>`
   - Se falhar em `transcribeBuffer`: verificar `GROQ_API_KEY` e limite do Groq (~25MB)
   - Se sucesso: job deve concluir sem erros

3. **Verificar resultado**
   - Material deve mudar para status "Pronto"
   - Abra o material e confira:
     - Resumo: deve refletir o conteúdo do áudio
     - Flashcards: conceitos extraídos da transcrição
     - Questionário: questões coerentes com o conteúdo

4. **Limite Groq**
   - Arquivos muito grandes podem exceder o limite
   - Se falhar, teste com áudio menor (1–2 min)

## Se algo falhar

- **"Texto extraído insuficiente"**: transcrição retornou vazio ou muito curto — verificar formato do áudio
- **Erro na transcrição**: verificar logs do worker para mensagem do Groq
- **Timeout**: arquivos grandes podem demorar — o worker tem retries
