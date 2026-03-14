import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getNextInterval } from '@/lib/spaced-rep/intervals';

async function processSingleSession(
  supabase: Awaited<ReturnType<typeof createClient>>,
  user: { id: string },
  data: { contentItemId: string; cardIndex?: number; confidence?: string; correct?: boolean; durationSeconds?: number }
) {
  const { contentItemId, cardIndex, confidence, correct, durationSeconds } = data;

  await supabase.from('study_sessions').insert({
    user_id: user.id,
    content_item_id: contentItemId,
    card_index: cardIndex ?? null,
    confidence: confidence ?? null,
    correct: correct ?? null,
    duration_seconds: durationSeconds ?? null,
  });

  if (confidence) {
    const { data: schedule } = await supabase
      .from('review_schedules')
      .select('id, interval_days')
      .eq('content_item_id', contentItemId)
      .eq('user_id', user.id)
      .eq('completed', false)
      .order('scheduled_date')
      .limit(1)
      .single();

    if (schedule) {
      const nextInterval = getNextInterval(schedule.interval_days, confidence);
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + nextInterval);

      await supabase
        .from('review_schedules')
        .update({ completed: true, completed_at: new Date().toISOString() })
        .eq('id', schedule.id);

      await supabase.from('review_schedules').insert({
        user_id: user.id,
        content_item_id: contentItemId,
        scheduled_date: nextDate.toISOString().split('T')[0],
        interval_days: nextInterval,
        completed: false,
      });
    }
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await request.json();

  // Batch de sessões offline
  if (body.offline && Array.isArray(body.offline)) {
    for (const s of body.offline) {
      await processSingleSession(supabase, user, {
        contentItemId: s.contentItemId,
        cardIndex: s.cardIndex,
        confidence: s.confidence,
        correct: s.correct,
        durationSeconds: s.durationSeconds,
      });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  }

  // Sessão única
  const { contentItemId, cardIndex, confidence, correct, durationSeconds } = body;
  if (!contentItemId) return NextResponse.json({ error: 'contentItemId obrigatório' }, { status: 400 });

  await processSingleSession(supabase, user, {
    contentItemId,
    cardIndex,
    confidence,
    correct,
    durationSeconds,
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
