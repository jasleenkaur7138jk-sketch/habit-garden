import Feather from "@react-native-vector-icons/feather";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Modal, Pressable, Switch, Text, TextInput, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({ label, onPress, variant = "primary", icon, disabled, loading, testID, style, a11y }: {
  label: string; onPress: () => void; variant?: Variant; icon?: string; disabled?: boolean; loading?: boolean; testID: string; style?: ViewStyle; a11y?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = variant === "primary" ? colors.onBrandPrimary : variant === "danger" ? colors.onError : colors.onSurface;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles[variant], (disabled || loading) && styles.disabled, pressed && styles.pressed, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Feather name={icon as any} size={18} color={fg} /> : null}
      <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon, testID }: { label: string; selected: boolean; onPress: () => void; icon?: string; testID: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = selected ? colors.onSurfaceInverse : colors.onSurfaceTertiary;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={label} onPress={onPress} style={[styles.chip, selected && styles.chipOn]}>
      {icon ? <Feather name={icon as any} size={14} color={fg} /> : null}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
      {selected ? <Feather name="check" size={14} color={fg} /> : null}
    </Pressable>
  );
}

export function Toggle({ value, onValueChange, testID, accessibilityLabel, disabled }: {
  value: boolean; onValueChange: (v: boolean) => void; testID: string; accessibilityLabel: string; disabled?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const offThumb = scheme === "dark" ? colors.onSurface : colors.surface;
  const offTrack = scheme === "dark" ? colors.muted : colors.borderStrong;
  return (
    <Switch testID={testID} accessibilityLabel={accessibilityLabel} value={value} onValueChange={onValueChange} disabled={disabled} style={disabled ? { opacity: 0.4 } : undefined}
      trackColor={{ true: colors.leaf, false: offTrack }} thumbColor={value ? colors.surface : offThumb} ios_backgroundColor={offTrack} />
  );
}

export function ScreenHeader({ title, right, back = true }: { title: string; right?: React.ReactNode; back?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      {back ? (
        <Pressable testID="header-back-button" accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
      ) : null}
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function ConfirmSheet({ visible, title, message, confirmLabel, onConfirm, onCancel, danger, requireText, testID, loading }: {
  visible: boolean; title: string; message: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean; requireText?: string; testID: string; loading?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState("");
  const blocked = !!requireText && typed.trim().toUpperCase() !== requireText;
  const close = () => { setTyped(""); onCancel(); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Dismiss" />
      <View testID={testID} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Text style={styles.sheetTitle}>{title}</Text>
        <Text style={styles.sheetMsg}>{message}</Text>
        {requireText ? (
          <TextInput
            testID={`${testID}-input`}
            value={typed}
            onChangeText={setTyped}
            placeholder={`Type ${requireText} to confirm`}
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            style={styles.input}
            accessibilityLabel={`Type ${requireText} to confirm`}
          />
        ) : null}
        <View style={styles.row}>
          <Button testID={`${testID}-cancel`} label="Cancel" variant="secondary" onPress={close} style={{ flex: 1 }} />
          <Button testID={`${testID}-confirm`} label={confirmLabel} variant={danger ? "danger" : "primary"} disabled={blocked} loading={loading}
            onPress={() => { setTyped(""); onConfirm(); }} style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}

export const useStyles = makeStyles((c) => ({
  btn: { minHeight: 52, borderRadius: radius.pill, paddingHorizontal: spacing.xl, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  primary: { backgroundColor: c.brandPrimary },
  secondary: { backgroundColor: c.surfaceTertiary },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.borderStrong },
  danger: { backgroundColor: c.error },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  btnText: { fontFamily: fonts.body, fontSize: 16, fontWeight: "500" },
  chip: { height: 40, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: c.surfaceTertiary, borderWidth: 1, borderColor: c.border },
  chipOn: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  chipText: { fontFamily: fonts.body, fontSize: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: c.surface },
  headerTitle: { flex: 1, fontFamily: fonts.display, fontSize: 22, color: c.onSurface },
  iconBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(20,28,20,0.45)" },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.lg },
  sheetTitle: { fontFamily: fonts.display, fontSize: 22, color: c.onSurface },
  sheetMsg: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: c.onSurfaceSecondary },
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, paddingHorizontal: spacing.lg, fontFamily: fonts.body, fontSize: 16, color: c.onSurface, backgroundColor: c.surfaceSecondary },
  row: { flexDirection: "row", gap: spacing.md },
}));
