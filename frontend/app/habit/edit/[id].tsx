import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { HabitForm } from "@/src/components/habit-form";
import { ScreenHeader } from "@/src/components/ui";
import { freqOn } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { fonts, useTheme } from "@/src/theme";

export default function EditHabit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { idx, today } = useApp();
  const { colors } = useTheme();
  const ix = idx.find((x) => x.habit.id === id);
  if (!ix) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <ScreenHeader title="Edit habit" />
        <Text style={{ fontFamily: fonts.body, color: colors.onSurface, padding: 24 }}>This habit no longer exists.</Text>
      </View>
    );
  }
  const h = ix.habit;
  return (
    <HabitForm
      habitId={h.id}
      initial={{ name: h.name, category: h.category, frequency: freqOn(ix, today), targetTime: h.targetTime, plantSpecies: h.plantSpecies, reminderEnabled: h.reminderEnabled, reminderTime: h.reminderTime }}
    />
  );
}
