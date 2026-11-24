import { FlexWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { themes, type ThemeColors } from "@/src/theme";

import type { WidgetData } from "./data";
import { plantSvg } from "./plant-svg";

type Hex = `#${string}`;

function Body({ data, c }: { data: WidgetData | null; c: ThemeColors }) {
  const h = (v: string) => v as Hex;
  const heading = { fontSize: 15, fontFamily: "Fraunces", color: h(c.onSurface) };
  const small = { fontSize: 12, fontFamily: "DMSans", color: h(c.muted) };
  if (!data || !data.hasHabits) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ height: "match_parent", width: "match_parent", backgroundColor: h(c.surface), borderRadius: 20, padding: 14, flexDirection: "row", alignItems: "center", flexGap: 12 }}>
        <SvgWidget svg={plantSvg("succulent", 0, false, c)} style={{ width: 56, height: 67 }} />
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget text="HabitBloom" style={heading} />
          <TextWidget text={data ? "Plant your first habit" : "Open HabitBloom to view your garden"} style={small} />
        </FlexWidget>
      </FlexWidget>
    );
  }
  const f = data.featured;
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ height: "match_parent", width: "match_parent", backgroundColor: h(c.surface), borderRadius: 20, padding: 12, flexDirection: "row", flexGap: 10 }}>
      {f && (
        <FlexWidget style={{ width: 76, alignItems: "center", backgroundColor: h(c.surfaceTertiary), borderRadius: 14, padding: 6 }}>
          <SvgWidget svg={plantSvg(f.species, f.stage, f.drooping, c)} style={{ width: 60, height: 72 }} />
          <TextWidget text={f.label} maxLines={2} style={{ fontSize: 10, fontFamily: "DMSans", color: h(c.onSurfaceSecondary), textAlign: "center" }} />
        </FlexWidget>
      )}
      <FlexWidget style={{ flex: 1, flexGap: 4 }}>
        <TextWidget text={data.scheduled ? `${data.completed} of ${data.scheduled} tended today` : "A rest day for your garden"} style={heading} />
        {data.scheduled > 0 && data.completed === data.scheduled && <TextWidget text="All tended for today." style={{ ...small, color: h(c.success) }} />}
        {data.habits.slice(0, 3).map((x) => (
          <FlexWidget key={x.id} style={{ flexDirection: "row", alignItems: "center", flexGap: 6, width: "match_parent" }}>
            <FlexWidget clickAction="TOGGLE_HABIT" clickActionData={{ habitId: x.id }}
              style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: h(x.done ? c.success : c.surfaceTertiary) }}>
              <TextWidget text={x.done ? "✓" : ""} style={{ fontSize: 14, color: h(c.onSuccess) }} />
            </FlexWidget>
            <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: `habitbloom://habit/${x.id}` }} style={{ flex: 1, flexDirection: "row", alignItems: "center", flexGap: 6 }}>
              <TextWidget text={`${x.name}`} maxLines={1} truncate="END" style={{ fontSize: 13, fontFamily: "DMSans", color: h(x.done ? c.muted : c.onSurface) }} />
              <TextWidget text={x.done ? "Done" : x.time} style={small} />
            </FlexWidget>
          </FlexWidget>
        ))}
        {data.habits.length > 3 && <TextWidget text={`+${data.habits.length - 3} more`} style={small} />}
      </FlexWidget>
    </FlexWidget>
  );
}

// The widget follows the phone's light/dark mode.
export function TodayWidget({ data }: { data: WidgetData | null }) {
  return { light: <Body data={data} c={themes.light} />, dark: <Body data={data} c={themes.dark!} /> };
}
