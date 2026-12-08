import LocationSpikeScreen from "../LocationSpikeScreen";
import React from "react";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import App from "../../App";
import { AccountGate } from "../AccountGate";
import { SyncProvider } from "../SyncProvider";
import { WalkSessionProvider } from "../WalkSession";
import { AppFonts } from "../ui/AppFonts";
import ComponentShowcase from "../ui/ComponentShowcase";

export default function Layout() {
  if (process.env.EXPO_PUBLIC_LOCATION_SPIKE === "1")
    return <LocationSpikeScreen />;
  if (__DEV__ && process.env.EXPO_PUBLIC_WALKING_DEMO === "1") return <App />;
  if (__DEV__ && process.env.EXPO_PUBLIC_UI_SHOWCASE === "1")
    return (
      <AppFonts>
        <ComponentShowcase />
      </AppFonts>
    );
  return (
    // Non-blocking: AccountGate must mount at once (see AppFonts).
    <AppFonts blocking={false}>
      <AccountGate>
        <SyncProvider>
          <WalkSessionProvider>
            <StatusBar style="dark" />
            <Tabs
              screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: "#141c30",
                tabBarInactiveTintColor: "#50596d",
                tabBarActiveBackgroundColor: "#ffcc43",
                tabBarStyle: { backgroundColor: "#f4f2ec" },
                tabBarIconStyle: { display: "none" },
                tabBarLabelPosition: "below-icon",
                tabBarLabelStyle: {
                  fontSize: 13,
                  fontWeight: "700",
                  marginVertical: 8,
                },
              }}
            >
              <Tabs.Screen name="index" options={{ title: "Map" }} />
              <Tabs.Screen name="activity" options={{ title: "Activity" }} />
              <Tabs.Screen name="guild" options={{ title: "Guild" }} />
              <Tabs.Screen name="goals" options={{ title: "Goals" }} />
              <Tabs.Screen name="profile" options={{ title: "Profile" }} />
              <Tabs.Screen name="auth/callback" options={{ href: null }} />
            </Tabs>
          </WalkSessionProvider>
        </SyncProvider>
      </AccountGate>
    </AppFonts>
  );
}
