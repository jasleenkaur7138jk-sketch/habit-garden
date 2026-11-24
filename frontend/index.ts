// App entry: expo-router plus the Android home-screen widget task (must be registered at startup for headless updates).
import "expo-router/entry";

import { registerWidget } from "./src/widget";

registerWidget();
