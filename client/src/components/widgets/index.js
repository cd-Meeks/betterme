import { MediaWidget } from "./MediaWidget";
import { FitnessWidget } from "./FitnessWidget";
import { NutritionWidget } from "./NutritionWidget";
import { SleepWidget } from "./SleepWidget";
import { MoodWidget } from "./MoodWidget";
import { ActivityWidget } from "./ActivityWidget";
import { BalanceWidget } from "./BalanceWidget";
import { WeeklyWidget } from "./WeeklyWidget";

export const WIDGETS = {
  media: { component: MediaWidget, icon: "🎞️", fit: true, to: "/media" },
  fitness: { component: FitnessWidget, icon: "🏋️", fit: true, to: "/fitness" },
  nutrition: { component: NutritionWidget, icon: "🥗", to: "/nutrition" },
  sleep: { component: SleepWidget, icon: "😴", to: "/sleep" },
  mood: { component: MoodWidget, icon: "🙂", fit: true, to: "/mood" },
  activity: { component: ActivityWidget, icon: "📰", fit: true },
  balance: { component: BalanceWidget, icon: "⚖️" },
  weekly: { component: WeeklyWidget, icon: "📅", fit: true },
};
