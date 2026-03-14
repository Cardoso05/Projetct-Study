import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface Flashcard {
  front: string;
  back: string;
}

export interface Question {
  type: 'multipla_escolha' | 'verdadeiro_falso' | 'dissertativa';
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
}

export interface ResumoResult {
  title: string;
  summary: string;
  topics: string[];
  highlights: string[];
}

export type ProfileOptions = {
  learningStyle?: 'visual' | 'auditivo' | 'leitura' | 'pratico' | null;
  preferredFormats?: string[];
};

function getLearningStyleInstruction(style: string | null | undefined): string {
  if (!style) return '';
  const instructions: Record<string, string> = {
    visual: 'O aluno aprende melhor visualmente. Priorize bullet points, listas, diagramas ASCII e estrutura em tópicos bem separados. Use formatação markdown com subtítulos e destaques.',
    auditivo: 'O aluno é auditivo. Escreva em estilo narrativo e fluido, com frases completas e conexão lógica entre ideias. Evite listas excessivas; prefira parágrafos que fluem.',
    leitura: 'O aluno prefere leitura/escrita. Inclua detalhamento textual, definições explícitas e vocabulário preciso. Estruture com claridade formal.',
    pratico: 'O aluno aprende fazendo. Priorize exemplos práticos, aplicações e exercícios embutidos. Inclua "como aplicar" e casos de uso.',
  };
  return instructions[style] ? `\n\nContexto de aprendizado: ${instructions[style]}` : '';
}

export async function generateResumo(
  text: string,
  title: string,
  options?: ProfileOptions
): Promise<ResumoResult> {
  const styleInstruction = getLearningStyleInstruction(options?.learningStyle ?? null);

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `Você é um tutor especialista em produzir resumos de estudo de alta qualidade em português brasileiro.

Analise o seguinte material de aula e gere um resumo estruturado em JSON com o formato abaixo.${styleInstruction}

Material: "${title}"

Conteúdo:
${text.slice(0, 8000)}

Retorne APENAS JSON válido no seguinte formato:
{
  "title": "Título do conteúdo",
  "summary": "Resumo completo em markdown com subtítulos, listas e destaques (mínimo 400 palavras)",
  "topics": ["Tópico 1", "Tópico 2", "..."],
  "highlights": ["Conceito chave 1", "Fórmula importante", "..."]
}`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Resposta inesperada da IA');

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('JSON não encontrado na resposta');

  return JSON.parse(jsonMatch[0]);
}

export async function generateFlashcards(
  text: string,
  title: string,
  options?: ProfileOptions
): Promise<Flashcard[]> {
  const styleInstruction = getLearningStyleInstruction(options?.learningStyle ?? null);

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `Você é um especialista em técnicas de memorização e aprendizado ativo.${styleInstruction}

Crie entre 15 e 25 flashcards de estudo em português brasileiro baseados no material abaixo.
Cada flashcard deve ter uma pergunta clara na frente e uma resposta objetiva no verso.
Inclua os conceitos mais importantes, definições, fórmulas e exemplos.

Material: "${title}"

Conteúdo:
${text.slice(0, 8000)}

Retorne APENAS JSON válido no formato:
[
  {"front": "Pergunta ou conceito", "back": "Resposta ou definição"},
  ...
]`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Resposta inesperada da IA');

  const jsonMatch = content.text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('JSON não encontrado na resposta');

  return JSON.parse(jsonMatch[0]);
}

export async function generateQuestions(
  text: string,
  title: string,
  options?: ProfileOptions
): Promise<Question[]> {
  const styleInstruction = getLearningStyleInstruction(options?.learningStyle ?? null);

  const message = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `Você é um professor especialista na criação de avaliações de aprendizagem em português brasileiro.${styleInstruction}

Crie 10 questões de avaliação baseadas no material abaixo.
Inclua questões de múltipla escolha (5), verdadeiro/falso (3) e dissertativas (2).

Material: "${title}"

Conteúdo:
${text.slice(0, 8000)}

Retorne APENAS JSON válido no formato:
[
  {
    "type": "multipla_escolha",
    "question": "Enunciado da questão",
    "options": ["A) opção", "B) opção", "C) opção", "D) opção"],
    "answer": "A) opção correta",
    "explanation": "Explicação da resposta"
  },
  {
    "type": "verdadeiro_falso",
    "question": "Afirmação para julgar",
    "answer": "Verdadeiro",
    "explanation": "Por quê é verdadeiro/falso"
  },
  {
    "type": "dissertativa",
    "question": "Pergunta dissertativa",
    "answer": "Resposta modelo esperada",
    "explanation": "Pontos esperados na resposta"
  }
]`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Resposta inesperada da IA');

  const jsonMatch = content.text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('JSON não encontrado na resposta');

  return JSON.parse(jsonMatch[0]);
}
