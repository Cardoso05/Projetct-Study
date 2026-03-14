// Intervalos de revisão espaçada baseados na curva de Ebbinghaus
// D+1, D+3, D+7, D+14, D+30

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;
export type ReviewInterval = (typeof REVIEW_INTERVALS)[number];

export function getNextInterval(
  currentInterval: number,
  confidence: 'facil' | 'medio' | 'dificil'
): number {
  const intervals = REVIEW_INTERVALS;
  const currentIndex = intervals.indexOf(currentInterval as ReviewInterval);

  switch (confidence) {
    case 'facil':
      // Avança dois intervalos
      return intervals[Math.min(currentIndex + 2, intervals.length - 1)];
    case 'medio':
      // Avança um intervalo
      return intervals[Math.min(currentIndex + 1, intervals.length - 1)];
    case 'dificil':
      // Volta ao início
      return intervals[0];
    default:
      return intervals[0];
  }
}

export function getFirstReviewDates(): Date[] {
  const today = new Date();
  return REVIEW_INTERVALS.map((days) => {
    const date = new Date(today);
    date.setDate(today.getDate() + days);
    return date;
  });
}

export function formatReviewDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function createInitialSchedules(contentItemId: string, userId: string) {
  const today = new Date();
  const firstDate = new Date(today);
  firstDate.setDate(today.getDate() + REVIEW_INTERVALS[0]);

  return {
    user_id: userId,
    content_item_id: contentItemId,
    scheduled_date: formatReviewDate(firstDate),
    interval_days: REVIEW_INTERVALS[0],
    completed: false,
  };
}
