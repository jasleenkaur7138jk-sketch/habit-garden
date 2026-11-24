import Feather from "@react-native-vector-icons/feather";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, makeStyles, useTheme } from "@/src/theme";

type Kind = "info" | "error" | "badge";
const Ctx = createContext<{ show: (msg: string, kind?: Kind) => void }>({ show: () => {} });
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ msg: string; kind: Kind } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((msg: string, kind: Kind = "info") => {
    setToast({ msg, kind });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  const value = useMemo(() => ({ show }), [show]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && (
        <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={[styles.wrap, { bottom: insets.bottom + 80 }]} pointerEvents="none">
          <View testID="toast" accessibilityLiveRegion="polite" style={[styles.toast, toast.kind === "error" && styles.error, toast.kind === "badge" && styles.badge]}>
            {toast.kind === "badge" && <Feather name="award" size={18} color={colors.onWarning} />}
            <Text style={[styles.text, toast.kind === "error" && styles.errorText, toast.kind === "badge" && styles.badgeText]}>{toast.msg}</Text>
          </View>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.surfaceInverse, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, maxWidth: 480 },
  error: { backgroundColor: c.error },
  badge: { backgroundColor: c.warning },
  badgeText: { color: c.onWarning },
  text: { color: c.onSurfaceInverse, fontFamily: fonts.body, fontSize: 14 },
  errorText: { color: c.onError },
}));
