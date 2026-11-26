import { TurboModuleRegistry } from "react-native";

export const WIDGET_NAME = "TodayGarden";
export const GARDEN_WIDGET_NAME = "GardenView";

// The widget's native module only exists in a real Android build (not Expo Go), and importing the
// library without it crashes, so everything is loaded lazily behind this check.
const available = () => {
  try {
    return !!TurboModuleRegistry.get("AndroidWidget");
  } catch {
    return false;
  }
};

type Info = { width: number; height: number };

function render(name: string, data: unknown, info: Info) {
  if (name === GARDEN_WIDGET_NAME) {
    const { GardenWidget } = require("./garden-widget");
    return GardenWidget({ data, width: info.width, height: info.height });
  }
  const { TodayWidget } = require("./today-widget");
  return TodayWidget({ data, height: info.height });
}

export function registerWidget() {
  if (!available()) return;
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  const { loadWidgetData } = require("./data");
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: {
    widgetInfo: Info & { widgetName: string }; widgetAction: string; clickAction?: string; clickActionData?: Record<string, unknown>; renderWidget: (w: unknown) => void;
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
    renderWidget(render(widgetInfo.widgetName, await loadWidgetData(), widgetInfo));
  });
}

// Called by the app whenever records or the garden arrangement change so home-screen widgets stay in sync.
export async function updateWidget() {
  if (!available()) return;
  const { requestWidgetUpdate } = require("react-native-android-widget");
  const { loadWidgetData } = require("./data");
  let data: unknown = null;
  try {
    data = await loadWidgetData();
  } catch {}
  for (const name of [WIDGET_NAME, GARDEN_WIDGET_NAME]) {
    try {
      await requestWidgetUpdate({ widgetName: name, renderWidget: (info: Info) => render(name, data, info) });
    } catch {
      // that widget isn't placed — nothing to update
    }
  }
}
