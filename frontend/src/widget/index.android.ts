import { TurboModuleRegistry } from "react-native";

export const WIDGET_NAME = "TodayGarden";

// The widget's native module only exists in a real Android build (not Expo Go), and importing the
// library without it crashes, so everything is loaded lazily behind this check.
const available = () => {
  try {
    return !!TurboModuleRegistry.get("AndroidWidget");
  } catch {
    return false;
  }
};

export function registerWidget() {
  if (!available()) return;
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  const { loadWidgetData } = require("./data");
  const { TodayWidget } = require("./today-widget");
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: {
    widgetInfo: { height: number }; widgetAction: string; clickAction?: string; clickActionData?: Record<string, unknown>; renderWidget: (w: unknown) => void;
  }) => {
    if (widgetAction === "WIDGET_DELETED") return;
    if (widgetAction === "WIDGET_CLICK" && clickAction === "TOGGLE_HABIT" && typeof clickActionData?.habitId === "string") {
      try {
        const { toggleFromWidget } = require("./data");
        await toggleFromWidget(clickActionData.habitId);
      } catch {
        // still redraw below so the widget shows the true saved state
      }
    }
    renderWidget(TodayWidget({ data: await loadWidgetData(), height: widgetInfo.height }));
  });
}

// Called by the app whenever records change so the home-screen widget stays in sync.
export async function updateWidget() {
  if (!available()) return;
  try {
    const { requestWidgetUpdate } = require("react-native-android-widget");
    const { loadWidgetData } = require("./data");
    const { TodayWidget } = require("./today-widget");
    const data = await loadWidgetData();
    await requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: (info: { height: number }) => TodayWidget({ data, height: info.height }) });
  } catch {
    // no widget placed yet — nothing to update
  }
}
