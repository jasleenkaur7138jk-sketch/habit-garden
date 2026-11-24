// HabitBloom design tokens. Keys match the "color" block of /app/design_guidelines.json.
import { useMemo, useSyncExternalStore } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

const light = {
  surface: "#FDFBF7",
  onSurface: "#2C3D2B",
  surfaceSecondary: "#F4F1EA",
  onSurfaceSecondary: "#3A4F39",
  surfaceTertiary: "#EAE5D9",
  onSurfaceTertiary: "#486047",
  surfaceInverse: "#2C3D2B",
  onSurfaceInverse: "#FDFBF7",
  muted: "#6E7E6D",
  brand: "#A3B19B",
  onBrand: "#2C3D2B",
  brandPrimary: "#B5664F",
  onBrandPrimary: "#FDFBF7",
  brandSecondary: "#D2A3A9",
  onBrandSecondary: "#4A2A2E",
  brandTertiary: "#E4E0EA",
  onBrandTertiary: "#31273B",
  success: "#5E7A52",
  onSuccess: "#FDFBF7",
  warning: "#D4B982",
  onWarning: "#45371A",
  error: "#B35C5C",
  onError: "#FDFBF7",
  info: "#A1B2BA",
  onInfo: "#223038",
  border: "#E5DFD1",
  borderStrong: "#C2B9A6",
  divider: "#EEE9DE",
  accentLavender: "#A79CB8",
  accentPink: "#D2A3A9",
  accentYellow: "#E2C27A",
  sage: "#A3B19B",
  soil: "#5C493B",
  potClay: "#C87965",
  leaf: "#6B8E55",
  leafDark: "#3A5728",
  stem: "#86A56E",
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  surface: "#1E261E",
  onSurface: "#E8EAE6",
  surfaceSecondary: "#273227",
  onSurfaceSecondary: "#D1D5CE",
  surfaceTertiary: "#303D30",
  onSurfaceTertiary: "#BAC0B8",
  surfaceInverse: "#FDFBF7",
  onSurfaceInverse: "#2C3D2B",
  muted: "#9AA699",
  brand: "#6B7F62",
  onBrand: "#FDFBF7",
  brandPrimary: "#C47460",
  onBrandPrimary: "#FDFBF7",
  brandSecondary: "#A6757A",
  onBrandSecondary: "#FDFBF7",
  brandTertiary: "#3A3542",
  onBrandTertiary: "#E4DEEC",
  success: "#8FAA80",
  onSuccess: "#1E261E",
  warning: "#B89C61",
  onWarning: "#36290D",
  error: "#D07A7A",
  onError: "#1E261E",
  info: "#687D87",
  onInfo: "#FDFBF7",
  border: "#3D4C3D",
  borderStrong: "#546354",
  divider: "#354235",
  accentLavender: "#A99FC0",
  accentPink: "#C48E95",
  accentYellow: "#D9B96E",
  sage: "#6B7F62",
  soil: "#4A382B",
  potClay: "#B36552",
  leaf: "#7FA067",
  leafDark: "#4E7038",
  stem: "#7E9B66",
};

export const defaultScheme = "light" satisfies ColorScheme;
export const themes: { light: ThemeColors; dark?: ThemeColors } = { light, dark };

export const fonts = { display: "Fraunces", body: "DMSans" };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

// Manual override kept in app state so it works everywhere (web has no Appearance.setColorScheme).
let override: ColorScheme | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setColorScheme(scheme: ColorScheme | null) {
  override = scheme;
  Appearance.setColorScheme?.(scheme ?? "unspecified");
  listeners.forEach((l) => l());
}

setColorScheme?.(themes.dark ? null : defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const system = useColorScheme();
  const manual = useSyncExternalStore(subscribe, () => override, () => override);
  const pick = manual ?? system;
  const scheme: ColorScheme = (pick === "light" || pick === "dark") && themes[pick] ? pick : defaultScheme;
  return { scheme, colors: themes[scheme] ?? themes.light };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}
