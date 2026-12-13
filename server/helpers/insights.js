export function buildInsights(stats) {
  const insights = [];

  if (stats.has_book && stats.movies_since_last_book >= 3) {
    insights.push(`You've logged ${stats.movies_since_last_book} movies since your last book. Maybe time to pick one up?`);
  } else if (!stats.has_book && stats.movies + stats.games > 0) {
    insights.push("No books logged yet. Your movies and games are winning this one.");
  }

  const gameMinutes = stats.game_minutes;
  const workoutMinutes = stats.workout_minutes;
  const gameHours = (gameMinutes / 60).toFixed(1);
  const workoutHours = (workoutMinutes / 60).toFixed(1);
  if (gameMinutes > 0 && gameMinutes === workoutMinutes) {
    insights.push(`Even split this month: ${gameHours} hrs gaming and ${workoutHours} hrs working out.`);
  } else if (gameMinutes > 0 && gameMinutes > workoutMinutes * 2) {
    insights.push(`This month: ${gameHours} hrs gaming vs ${workoutHours} hrs working out.`);
  } else if (gameMinutes > workoutMinutes) {
    insights.push(`A bit more time gaming (${gameHours} hrs) than working out (${workoutHours} hrs) this month.`);
  } else if (workoutMinutes > gameMinutes) {
    insights.push(`You've put more time into the gym (${workoutHours} hrs) than games (${gameHours} hrs) this month. Nice.`);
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
