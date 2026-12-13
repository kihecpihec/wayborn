import React from "react";
import { Tabs } from "expo-router";
import { color, Icon, typography } from "../ui";
import { primaryTabs } from "./tabs";

/**
 * Web fallback. Browsers have no system tab bar and Expo Router's web native tabs
 * float a pill over the top of the screen, which would cover the map heading. The
 * web build is a development and browser-test surface, so it keeps the JavaScript
 * bottom tabs, styled in the same navy and gold. The banner is pinned inside each
 * non-Map screen (TabScreen), as on Android and iOS before 26.
 */
export function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.textSecondary,
        tabBarStyle: {
          backgroundColor: color.background,
          borderTopColor: color.separator,
          height: 60,
        },
        tabBarLabelStyle: {
          fontFamily: typography.status.fontFamily,
          fontSize: 12,
          lineHeight: 16,
        },

      }}
    >
      {primaryTabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color: tint }) => (
              <Icon name={tab.icon} size={24} color={String(tint)} weight="regular" />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
