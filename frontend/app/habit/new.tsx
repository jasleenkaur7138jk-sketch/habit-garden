import { HabitForm } from "@/src/components/habit-form";
import { useApp } from "@/src/data/store";

export default function NewHabit() {
  const { settings } = useApp();
  return (
    <HabitForm
      initial={{ name: "", category: "water", frequency: "daily", targetTime: "08:00", plantSpecies: settings.favoriteSpecies ?? "succulent", reminderEnabled: false, reminderTime: "08:00" }}
    />
  );
}
