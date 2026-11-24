import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, makeStyles } from "@/src/theme";

type Kind = "info" | "error";
const Ctx = createContext<{ show: (msg: string, kind?: Kind) => void }>({ show: () => {} });
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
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
          <View testID="toast" accessibilityLiveRegion="polite" style={[styles.toast, toast.kind === "error" && styles.error]}>
            <Text style={[styles.text, toast.kind === "error" && styles.errorText]}>{toast.msg}</Text>
          </View>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { backgroundColor: c.surfaceInverse, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, maxWidth: 480 },
  error: { backgroundColor: c.error },
  text: { color: c.onSurfaceInverse, fontFamily: fonts.body, fontSize: 14 },
  errorText: { color: c.onError },
}));
