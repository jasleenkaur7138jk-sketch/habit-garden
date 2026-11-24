import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, LogBox, Platform, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { BadgeWatcher } from "@/src/components/badges";
import { CelebrationProvider } from "@/src/components/celebration";
import { ErrorBoundary } from "@/src/components/error-boundary";
import { ReminderPermissionProvider } from "@/src/components/reminder-permission";
import { ToastProvider } from "@/src/components/toast";
import { Button } from "@/src/components/ui";
import { AppProvider, useApp } from "@/src/data/store";
import { queryClient } from "@/src/query-client";
import { fonts, useTheme } from "@/src/theme";

LogBox.ignoreAllLogs(true);

// Opens the related habit when a reminder notification is tapped.
function NotificationRouter() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const id = response?.notification.request.content.data?.habitId;
    if (typeof id === "string") router.push(`/habit/${id}`);
  }, [response, router]);
  return null;
}

function Gate() {
  const { status, retryLoad } = useApp();
  const { colors, scheme } = useTheme();
  if (status !== "ready") {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface }]}>
        {status === "loading" ? (
          <ActivityIndicator testID="app-loading" color={colors.brandPrimary} />
        ) : (
          <View testID="storage-error" style={{ gap: 16, alignItems: "center", padding: 24 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.onSurface, textAlign: "center" }}>We couldn&apos;t open your garden</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.onSurfaceSecondary, textAlign: "center" }}>
              Your saved records couldn&apos;t be read on this device. Nothing has been changed or overwritten.
            </Text>
            <Button testID="storage-retry-button" label="Try again" onPress={retryLoad} />
          </View>
        )}
      </View>
    );
  }
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {Platform.OS !== "web" && <NotificationRouter />}
      <BadgeWatcher />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="habit/new" />
        <Stack.Screen name="habit/[id]" />
        <Stack.Screen name="habit/edit/[id]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Fraunces: require("../assets/fonts/Fraunces.ttf"),
    DMSans: require("../assets/fonts/DMSans.ttf"),
  });
  if (!loaded) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <KeyboardProvider>
            <ToastProvider>
              <AppProvider>
                <ReminderPermissionProvider>
                  <CelebrationProvider>
                    <Gate />
                  </CelebrationProvider>
                </ReminderPermissionProvider>
              </AppProvider>
            </ToastProvider>
          </KeyboardProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
