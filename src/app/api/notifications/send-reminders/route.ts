import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import webpush from 'web-push';

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

// Esta rota é chamada por um cron job no Railway (ou manualmente)
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const supabase = await createServiceClient();
  const today = new Date().toISOString().split('T')[0];

  const { data: schedules } = await supabase
    .from('review_schedules')
    .select('user_id, content_items(title)')
    .eq('completed', false)
    .eq('scheduled_date', today);

  if (!schedules || schedules.length === 0) {
    return NextResponse.json({ sent: 0 });
  }

  const userSchedules = schedules.reduce((acc, s) => {
    if (!acc[s.user_id]) acc[s.user_id] = [];
    acc[s.user_id].push(s);
    return acc;
  }, {} as Record<string, typeof schedules>);

  let sent = 0;

  for (const [userId, items] of Object.entries(userSchedules)) {
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (!subs || subs.length === 0) continue;

    const payload = JSON.stringify({
      title: `${items.length} revisão${items.length > 1 ? 'ões' : ''} para hoje`,
      body: `Não perca o momento ideal de revisar: ${items[0]?.content_items?.title}${items.length > 1 ? ` e mais ${items.length - 1}` : ''}.`,
      icon: '/icons/icon-192x192.png',
      url: '/calendario',
    });

    await Promise.allSettled(
      subs.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        )
      )
    );

    sent += subs.length;
  }

  return NextResponse.json({ sent });
}
