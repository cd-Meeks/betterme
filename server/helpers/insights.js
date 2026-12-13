export function buildInsights(stats) {
  const insights = [];

  if (stats.has_book && stats.movies_since_last_book >= 3) {
    insights.push(`You've logged ${stats.movies_since_last_book} movies since your last book. Maybe time to pick one up?`);
  } else if (!stats.has_book && stats.movies + stats.games > 0) {
    insights.push("No books logged yet. Your movies and games are winning this one.");
  }

  const gameHours = stats.game_minutes / 60;
  const workoutHours = stats.workout_minutes / 60;
  if (gameHours > 0 && gameHours > workoutHours * 2) {
    insights.push(`This month: ${gameHours.toFixed(1)} hrs gaming vs ${workoutHours.toFixed(1)} hrs working out.`);
  } else if (workoutHours > 0 && workoutHours >= gameHours) {
    insights.push(`You've put more time into the gym (${workoutHours.toFixed(1)} hrs) than games this month. Nice.`);
  }

  if (stats.workouts > stats.workouts_last_month_same_point) {
    insights.push(`${stats.workouts} workouts so far this month, up from ${stats.workouts_last_month_same_point} at this point last month.`);
  } else if (stats.workouts < stats.workouts_last_month_same_point) {
    insights.push(`${stats.workouts} workouts so far this month, down from ${stats.workouts_last_month_same_point} at this point last month.`);
  }

  if (stats.avg_sleep !== null && stats.avg_sleep < 7) {
    insights.push(`You're averaging ${stats.avg_sleep} hrs of sleep over the last two weeks. Under 7 is rough.`);
  }

  if (stats.avg_mood !== null && stats.avg_mood <= 2.5) {
    insights.push(`Your average mood over the last two weeks is ${stats.avg_mood} stars. Be kind to yourself.`);
  }

  if (insights.length === 0) {
    insights.push("Log a few more things and insights will start showing up here.");
  }

  return insights;
}
