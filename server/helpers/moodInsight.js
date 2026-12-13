const MIN_DAYS = 3;
const MIN_DIFFERENCE = 0.3;

const PHRASES = {
  workout: { better: "on days you work out", worse: "on days you skip the gym" },
  sleep: { better: "after nights with 7+ hours of sleep", worse: "after nights under 7 hours of sleep" },
  media: { better: "on days you finish or start a book, movie or game", worse: "on days you don't log any media" },
};

export function buildMoodInsight(factors) {
  let best = null;
  for (const row of factors) {
    if (row.with_n < MIN_DAYS || row.without_n < MIN_DAYS) continue;
    const difference = row.with_avg - row.without_avg;
    if (Math.abs(difference) < MIN_DIFFERENCE) continue;
    if (!best || Math.abs(difference) > Math.abs(best.difference)) {
      best = { factor: row.factor, difference, days: row.with_n + row.without_n };
    }
  }

  if (!best) {
    return {
      text: "Keep rating your days. Once there's enough data, this will show what lines up with your better days.",
      factor: null,
    };
  }

  const amount = Math.abs(best.difference).toFixed(1);
  const phrase = best.difference > 0 ? PHRASES[best.factor].better : PHRASES[best.factor].worse;
  return {
    text: `Your mood is about ${amount}★ higher ${phrase}.`,
    factor: best.factor,
    days: best.days,
  };
}
