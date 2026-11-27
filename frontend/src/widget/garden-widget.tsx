import { FlexWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { themes, type ThemeColors } from "@/src/theme";

import type { WidgetData } from "./data";
import { gardenSvg } from "./garden-svg";
import { plantSvg } from "./plant-svg";

type Hex = `#${string}`;
const h = (v: string) => v as Hex;

function Body({ data, c, width, height }: { data: WidgetData | null; c: ThemeColors; width: number; height: number }) {
  const heading = { fontSize: 15, fontFamily: "Fraunces", color: h(c.onSurface) };
  const small = { fontSize: 12, fontFamily: "DMSans", color: h(c.muted) };
  if (!data || !data.hasHabits) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ height: "match_parent", width: "match_parent", backgroundColor: h(c.surface), borderRadius: 20, padding: 14, flexDirection: "row", alignItems: "center", flexGap: 12 }}>
        <SvgWidget svg={plantSvg("succulent", 0, false, c)} style={{ width: 56, height: 67 }} />
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget text="Your garden" style={heading} />
          <TextWidget text={data ? "Plant your first habit to start your garden" : "Open Habit Bloom to view your garden"} style={small} />
        </FlexWidget>
      </FlexWidget>
    );
  }
  const allDone = data.scheduled > 0 && data.completed === data.scheduled;
  const W = Math.max(80, Math.round(width - 20));
  const H = Math.max(60, Math.round(height - 20 - 28));
  return (
    <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: "habitbloom://garden" }}
      style={{ height: "match_parent", width: "match_parent", backgroundColor: h(c.surface), borderRadius: 20, padding: 10, flexGap: 6 }}>
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", width: "match_parent", height: 22 }}>
        <TextWidget text="Your garden" style={{ ...heading, flex: 1 } as any} />
        <TextWidget text={!data.scheduled ? "A rest day" : allDone ? "All tended today" : `${data.completed} of ${data.scheduled} tended today`}
          style={{ ...small, color: h(allDone ? c.success : c.onSurfaceSecondary) }} />
      </FlexWidget>
      <SvgWidget svg={gardenSvg(data.garden, c, W, H, allDone)} style={{ width: W, height: H }} />
    </FlexWidget>
  );
}

// Follows the phone's light/dark mode and scales the garden picture to the widget's size.
export function GardenWidget({ data, width = 320, height = 180 }: { data: WidgetData | null; width?: number; height?: number }) {
  return {
    light: <Body data={data} c={themes.light} width={width} height={height} />,
    dark: <Body data={data} c={themes.dark!} width={width} height={height} />,
  };
}
