import { HabitForm } from "@/src/components/habit-form";

export default function NewHabit() {
  return (
    <HabitForm
      initial={{ name: "", category: "water", frequency: "daily", targetTime: "08:00", plantSpecies: "succulent", reminderEnabled: false, reminderTime: "08:00" }}
    />
  );
}
